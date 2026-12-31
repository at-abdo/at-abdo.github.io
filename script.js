'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get() { try { return localStorage.getItem('lang'); } catch { return null; } },
  set(v) { try { localStorage.setItem('lang', v); } catch { /* stockage bloqué */ } },
};

/* ---------- Titre : chaque mot monte à son tour ---------- */
function splitTitle() {
  const h1 = $('h1');
  let n = 0;
  const walk = (node) => {
    [...node.childNodes].forEach((c) => {
      if (c.nodeType === 1) return walk(c);
      const parts = c.textContent.split(/(\s+)/).map((t) => {
        if (!t.trim()) return document.createTextNode(t);
        const w = document.createElement('span');
        const i = document.createElement('span');
        w.className = 'w';
        i.textContent = t;
        i.style.setProperty('--n', n++);
        w.append(i);
        return w;
      });
      c.replaceWith(...parts);
    });
  };
  if (!calm) walk(h1);
}

/* ---------- Français / anglais ---------- */
const langBtn = $('.lang');
const texts = $$('[data-en]');
texts.forEach((el) => { el.dataset.fr = el.innerHTML; });
function setLang(lang) {
  texts.forEach((el) => { el.innerHTML = el.dataset[lang]; });
  document.documentElement.lang = lang;
  document.title = lang === 'fr'
    ? 'Abderrahmane Atouani, développeur Full Stack à Casablanca'
    : 'Abderrahmane Atouani, Full Stack developer in Casablanca';
  langBtn.textContent = lang === 'fr' ? 'EN' : 'FR';
  langBtn.setAttribute('aria-label', lang === 'fr' ? 'Switch to English' : 'Passer en français');
  splitTitle();
}
const asked = new URLSearchParams(location.search).get('lang');
let lang = [asked, store.get()].find((l) => l === 'fr' || l === 'en') || 'fr';
setLang(lang);
langBtn.addEventListener('click', () => {
  lang = lang === 'fr' ? 'en' : 'fr';
  store.set(lang);
  setLang(lang);
  drawLinks();
});

/* ---------- Apparition au défilement ---------- */
$$('.service-list article').forEach((el, i) => el.style.setProperty('--d', `${(i % 2) * 0.12}s`));
$$('.steps').forEach((ol) => $$('li', ol).forEach((li, i) => li.style.setProperty('--i', i)));
const seen = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    seen.unobserve(e.target);
  });
}, { rootMargin: '0px 0px -8% 0px' });
$$('.rv').forEach((el) => seen.observe(el));

/* ---------- Défilement : barre, captures, frise ---------- */
const nav = $('.nav');
const shots = $$('.shot');
const lines = $$('.timeline');
const navLinks = $$('.nav nav a');
const targets = navLinks.map((a) => $(a.getAttribute('href')));
const clamp = (v) => Math.min(1, Math.max(0, v));
let queued = false;
function onScroll() {
  queued = false;
  const vh = innerHeight;
  const max = document.documentElement.scrollHeight - vh;
  $('.progress').style.setProperty('--p', max > 0 ? clamp(scrollY / max) : 0);
  nav.classList.toggle('solid', scrollY > 30);
  let current = -1;
  targets.forEach((t, i) => { if (t.getBoundingClientRect().top < vh * 0.4) current = i; });
  if ($('#contact').getBoundingClientRect().top < vh * 0.4) current = -1;
  navLinks.forEach((a, i) => a.classList.toggle('on', i === current));
  if (calm) return;
  shots.forEach((s) => {
    const r = s.getBoundingClientRect();
    s.style.setProperty('--t', clamp((r.top - vh * 0.3) / (vh * 0.7)).toFixed(3));
  });
  lines.forEach((l) => {
    const r = l.getBoundingClientRect();
    l.style.setProperty('--fill', clamp((vh * 0.75 - r.top) / r.height).toFixed(3));
  });
}
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', queue);
onScroll();

/* ---------- Portrait : suit légèrement la souris ---------- */
const hero = $('.hero');
const frame = $('.portrait-in');
if (!calm && matchMedia('(hover: hover)').matches) {
  hero.addEventListener('pointermove', (e) => {
    const x = e.clientX / innerWidth - 0.5;
    const y = e.clientY / innerHeight - 0.5;
    frame.style.setProperty('--ry', `${x * 9}deg`);
    frame.style.setProperty('--rx', `${-y * 7}deg`);
    frame.style.setProperty('--tx', `${-x * 14}px`);
    frame.style.setProperty('--ty', `${-y * 10}px`);
  });
  hero.addEventListener('pointerleave', () => frame.removeAttribute('style'));
}

/* ---------- Fond de l'accueil : des données qui circulent ---------- */
(function flow() {
  const cv = $('.flow');
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  let w, h, paths, id = 0;
  const point = (p, t) => {
    const u = 1 - t;
    return [
      u * u * u * p.x0 + 3 * u * u * t * p.x1 + 3 * u * t * t * p.x2 + t * t * t * p.x3,
      u * u * u * p.y0 + 3 * u * u * t * p.y0 + 3 * u * t * t * p.y3 + t * t * t * p.y3,
    ];
  };
  function size() {
    const r = Math.min(devicePixelRatio || 1, 2);
    w = cv.clientWidth; h = cv.clientHeight;
    cv.width = w * r; cv.height = h * r;
    ctx.setTransform(r, 0, 0, r, 0, 0);
    const n = 13;
    paths = Array.from({ length: n }, (_, i) => ({
      x0: -20, x1: w * 0.42, x2: w * 0.5, x3: w + 20,
      y0: h * (i + 0.5) / n,
      y3: h * (((i * 5) % n) + 0.5) / n,
      off: (i * 0.37) % 1,
      speed: 0.035 + (i % 4) * 0.01,
    }));
  }
  function draw(ms) {
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = 1;
    paths.forEach((p, i) => {
      ctx.strokeStyle = 'rgba(96,137,224,.17)';
      ctx.beginPath();
      ctx.moveTo(p.x0, p.y0);
      ctx.bezierCurveTo(p.x1, p.y0, p.x2, p.y3, p.x3, p.y3);
      ctx.stroke();
      const t = (ms / 1000 * p.speed + p.off) % 1;
      for (let k = 0; k < 9; k++) {
        const s = t - k * 0.005;
        if (s < 0) break;
        const [x, y] = point(p, s);
        ctx.fillStyle = i % 4 === 0 ? `rgba(255,200,87,${0.75 - k * 0.08})` : `rgba(134,170,255,${0.65 - k * 0.07})`;
        ctx.beginPath();
        ctx.arc(x, y, 2.3 - k * 0.18, 0, 7);
        ctx.fill();
      }
    });
  }
  const loop = (ms) => { draw(ms); id = requestAnimationFrame(loop); };
  size();
  draw(4000);
  addEventListener('resize', () => { size(); draw(4000); });
  if (calm) return;
  new IntersectionObserver(([e]) => {
    cancelAnimationFrame(id);
    if (e.isIntersecting) id = requestAnimationFrame(loop);
  }).observe(cv);
})();

/* ---------- Démonstration du rapprochement ---------- */
const demo = $('.demo');
const svg = $('.links');
const left = $$('.left li');
const right = $$('.right li');
const match = [2, 0, 1, 3];
const curves = match.map(() => {
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('pathLength', '1');
  svg.append(p);
  return p;
});
function drawLinks() {
  const box = svg.getBoundingClientRect();
  match.forEach((to, i) => {
    const a = left[i].getBoundingClientRect();
    const b = right[to].getBoundingClientRect();
    const x1 = a.right - box.left, y1 = a.top + a.height / 2 - box.top;
    const x2 = b.left - box.left, y2 = b.top + b.height / 2 - box.top;
    const m = (x1 + x2) / 2;
    curves[i].setAttribute('d', `M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}`);
  });
}
new ResizeObserver(drawLinks).observe($('.demo-body'));
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
let run = 0;
async function play() {
  const me = ++run;
  [...left, ...right].forEach((li) => li.classList.remove('ok', 'scan'));
  curves.forEach((c) => c.classList.remove('go'));
  $('.count').textContent = 0;
  drawLinks();
  if (!calm) await wait(700);
  for (let i = 0; i < match.length; i++) {
    if (me !== run) return;
    left[i].classList.add('scan');
    if (!calm) await wait(450);
    if (me !== run) return;
    curves[i].classList.add('go');
    if (!calm) await wait(600);
    if (me !== run) return;
    left[i].classList.replace('scan', 'ok');
    right[match[i]].classList.add('ok');
    $('.count').textContent = i + 1;
    if (!calm) await wait(350);
  }
}
$('.replay').addEventListener('click', play);
const demoSeen = new IntersectionObserver(([e]) => {
  if (e.isIntersecting) { demoSeen.disconnect(); play(); }
}, { threshold: 0.45 });
demoSeen.observe(demo);

/* ---------- Captures ---------- */
const viewer = $('.viewer');
$$('.zoom').forEach((b) => b.addEventListener('click', () => {
  const img = $('img', viewer);
  img.src = b.dataset.full;
  img.alt = $('img', b).alt;
  viewer.showModal();
}));
$('.close').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', (e) => { if (e.target === viewer) viewer.close(); });
$$('.thumbs button').forEach((b) => b.addEventListener('click', () => {
  $$('.thumbs button').forEach((o) => o.setAttribute('aria-pressed', o === b));
  const main = $('.main-shot');
  main.dataset.full = b.dataset.src;
  const img = $('img', main);
  img.src = b.dataset.src;
  img.alt = `Lqani : ${b.textContent}`;
  if (!calm) img.animate([{ opacity: 0.2 }, { opacity: 1 }], 350);
}));

/* ---------- Copier l'adresse ---------- */
$('.copy').addEventListener('click', async (e) => {
  const b = e.currentTarget;
  const mail = 'atouaniabdo@gmail.com';
  try {
    await navigator.clipboard.writeText(mail);
    b.textContent = lang === 'fr' ? 'Adresse copiée' : 'Address copied';
  } catch {
    b.textContent = mail;
  }
  setTimeout(() => { b.innerHTML = b.dataset[lang]; }, 2200);
});
