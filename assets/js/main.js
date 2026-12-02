/* Ladislas · interactions de la landing page */

const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Header : masqué en descendant, visible en remontant ---------- */
function initHeader() {
  const header = $('[data-header]');
  let lastY = 0;
  addEventListener('scroll', () => {
    const y = scrollY;
    header.classList.toggle('is-hidden', y > lastY && y > 200);
    lastY = y;
  }, { passive: true });

  const burger = $('[data-burger]');
  const menu = $('[data-menu]');
  const toggle = (open) => {
    burger.classList.toggle('is-open', open);
    menu.classList.toggle('is-open', open);
  };
  burger.addEventListener('click', () => toggle(!menu.classList.contains('is-open')));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => toggle(false)));
}

/* ---------- Hero : diaporama en fondu ---------- */
function initHeroSlides(interval = 6000) {
  const slides = $$('.hero__slide');
  const dotsWrap = $('[data-dots]');
  const caption = $('[data-caption-target]');
  let current = 0;
  let timer;

  const dots = slides.map((_, i) => {
    const b = document.createElement('button');
    b.setAttribute('aria-label', `Œuvre ${i + 1}`);
    b.addEventListener('click', () => go(i));
    dotsWrap.appendChild(b);
    return b;
  });

  function go(i) {
    slides[current].classList.remove('is-active');
    dots[current].classList.remove('is-active');
    current = (i + slides.length) % slides.length;
    slides[current].classList.add('is-active');
    // relance l'animation de la barre
    dots[current].classList.remove('is-active');
    void dots[current].offsetWidth;
    dots[current].classList.add('is-active');
    caption.textContent = slides[current].dataset.caption;
    clearTimeout(timer);
    if (!reduceMotion) timer = setTimeout(() => go(current + 1), interval);
  }
  go(0);
}

/* ---------- Manifeste : mots qui s'allument au scroll ---------- */
function initWordReveal() {
  const el = $('[data-words]');
  el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(' ');
  const words = $$('.w', el);

  const update = () => {
    const r = el.getBoundingClientRect();
    const progress = Math.min(1, Math.max(0, (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.3)));
    const lit = Math.round(progress * words.length);
    words.forEach((w, i) => w.classList.toggle('is-lit', i < lit));
  };
  addEventListener('scroll', update, { passive: true });
  update();
}

/* ---------- Carrousel d'œuvres : drag, curseur, progression, filtres ---------- */
function initWorksCarousel() {
  const track = $('[data-track]');
  const bar = $('[data-progress]');
  const cursor = $('.cursor');
  let down = false, startX = 0, startScroll = 0, moved = false;

  const updateProgress = () => {
    const max = track.scrollWidth - track.clientWidth;
    const ratio = max > 0 ? track.scrollLeft / max : 1;
    bar.style.width = `${Math.max(8, ratio * 100)}%`;
  };

  track.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') return;
    down = true; moved = false; startX = e.clientX; startScroll = track.scrollLeft;
    cursor.classList.add('is-pressed');
  });
  addEventListener('pointermove', (e) => {
    cursor.style.translate = `${e.clientX}px ${e.clientY}px`;
    if (!down) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 4) { moved = true; track.classList.add('is-dragging'); }
    track.scrollLeft = startScroll - dx;
  });
  addEventListener('pointerup', () => {
    down = false;
    track.classList.remove('is-dragging');
    cursor.classList.remove('is-pressed');
  });
  track.addEventListener('click', (e) => { if (moved) e.preventDefault(); }, true);

  track.addEventListener('mouseenter', () => cursor.classList.add('is-visible'));
  track.addEventListener('mouseleave', () => cursor.classList.remove('is-visible'));
  track.addEventListener('scroll', updateProgress, { passive: true });

  // Défilement vertical de la molette converti en horizontal
  track.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    const max = track.scrollWidth - track.clientWidth;
    const atEdge = (e.deltaY < 0 && track.scrollLeft <= 0) || (e.deltaY > 0 && track.scrollLeft >= max - 1);
    if (atEdge) return;
    e.preventDefault();
    track.scrollLeft += e.deltaY;
  }, { passive: false });

  // Filtres
  const buttons = $$('[data-filters] button');
  buttons.forEach((btn) => btn.addEventListener('click', () => {
    buttons.forEach((b) => b.classList.toggle('is-active', b === btn));
    const f = btn.dataset.filter;
    $$('.card', track).forEach((card) => {
      card.classList.toggle('is-hidden', f !== 'all' && !card.dataset.cat.split(' ').includes(f));
    });
    track.scrollTo({ left: 0, behavior: 'smooth' });
    requestAnimationFrame(updateProgress);
  }));

  updateProgress();
}

/* ---------- Apparitions au scroll + compteurs ---------- */
function initReveals() {
  const targets = $$('.section-title, .card, .stats > div, .engagements li, .artist__visual, .artist blockquote, .post, .shop, .footer__title, .ocean__title, .ocean__lead');
  targets.forEach((el) => el.setAttribute('data-reveal', ''));

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      const counter = $('[data-count]', entry.target);
      if (counter) countUp(counter);
      io.unobserve(entry.target);
    });
  }, { threshold: 0.15 });
  targets.forEach((el) => io.observe(el));
}

function countUp(el) {
  const target = Number(el.dataset.count);
  const suffix = el.dataset.suffix || '';
  const start = performance.now();
  const dur = 1400;
  const tick = (now) => {
    const t = Math.min(1, (now - start) / dur);
    el.textContent = Math.round(target * (1 - Math.pow(1 - t, 3))) + suffix;
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* ---------- Parallaxe de la section océan ---------- */
function initParallax() {
  const layer = $('[data-parallax]');
  if (!layer || reduceMotion) return;
  const section = layer.parentElement;
  addEventListener('scroll', () => {
    const r = section.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
    layer.style.transform = `translate3d(0, ${p * -12}%, 0)`;
  }, { passive: true });
}

/* ---------- Marquee : duplique la rangée pour une boucle continue ---------- */
function initMarquee() {
  const row = $('[data-marquee]');
  row.innerHTML += row.innerHTML;
  $$('img', row).slice(row.children.length / 2).forEach((img) => img.setAttribute('aria-hidden', 'true'));
}

/* ---------- Newsletter (prototype) ---------- */
function initNewsletter() {
  const form = $('[data-newsletter]');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    form.innerHTML = '<p style="padding:1rem 0;margin:0;color:var(--sun)">Merci, à très vite dans votre boîte mail 🌊</p>';
  });
}

initHeader();
initHeroSlides();
initWordReveal();
initWorksCarousel();
initReveals();
initParallax();
initMarquee();
initNewsletter();
