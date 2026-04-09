/* ============================================================
   RESEARCH LANDING — script.js
   ============================================================ */

// ── НАСТРОЙКИ ─────────────────────────────────────────────
const TOTAL_NEEDED   = 70;
const FALLBACK_COUNT = 15; // показывается, пока не загрузятся реальные данные

// 👇 Вставь сюда URL из Google Apps Script после деплоя (см. инструкцию)
// Пример: 'https://script.google.com/macros/s/AKfycb.../exec'
const TRACKER_URL = 'https://script.google.com/macros/s/AKfycby7lgwTreFSwZOBzp2vsIU_U9sRMFS0ynP0SpI3LRaNK3rgIwPuxBSkDox-zoxZ0Unr/exec';

const PAGE_URL   = window.location.href;
const SHARE_TEXT = 'Прими участие в психологическом исследовании — займёт 40–45 минут, и получишь шоколадку в подарок! 🍫';

// ── ТЁМНАЯ ТЕМА ───────────────────────────────────────────
(function () {
  const toggle = document.querySelector('[data-theme-toggle]');
  const root   = document.documentElement;
  let   theme  = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

  root.setAttribute('data-theme', theme);
  updateToggleIcon(toggle, theme);

  if (toggle) {
    toggle.addEventListener('click', () => {
      theme = theme === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', theme);
      updateToggleIcon(toggle, theme);
    });
  }

  function updateToggleIcon(btn, t) {
    if (!btn) return;
    btn.setAttribute('aria-label', 'Переключить на ' + (t === 'dark' ? 'светлую' : 'тёмную') + ' тему');
    btn.innerHTML = t === 'dark'
      ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>'
      : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  }
})();

// ── HEADER SCROLL ─────────────────────────────────────────
(function () {
  const header = document.querySelector('.header');
  if (!header) return;
  window.addEventListener('scroll', () => {
    header.classList.toggle('header--scrolled', window.scrollY > 10);
  }, { passive: true });
})();

// ── ЗАГРУЗКА РЕАЛЬНОГО СЧЁТЧИКА ───────────────────────────
async function fetchRealCount() {
  if (!TRACKER_URL) return null;
  try {
    const res  = await fetch(TRACKER_URL, { mode: 'cors' });
    const data = await res.json();
    if (typeof data.count === 'number') return data.count;
  } catch (e) {
    console.warn('[Tracker] Не удалось загрузить данные:', e);
  }
  return null;
}

// ── АНИМАЦИЯ СЧЁТЧИКА ─────────────────────────────────────
function animateCounter(target, currentDisplayed) {
  const filledEl = document.getElementById('progress-filled');
  const barEl    = document.getElementById('progress-bar');
  const spotsEl  = document.getElementById('spots-left');

  const start    = currentDisplayed;
  const duration = target > start ? 1000 : 600;
  const steps    = 30;
  const diff     = target - start;
  let   step     = 0;

  const timer = setInterval(() => {
    step++;
    const progress = step / steps;
    const eased    = 1 - Math.pow(1 - progress, 3); // ease-out cubic
    const rounded  = Math.round(start + diff * eased);
    const pct      = (rounded / TOTAL_NEEDED) * 100;

    if (filledEl) filledEl.textContent = rounded;
    if (barEl)    barEl.style.width    = Math.min(pct, 100) + '%';
    if (spotsEl)  spotsEl.textContent  = Math.max(0, TOTAL_NEEDED - rounded);

    if (step >= steps) {
      clearInterval(timer);
      if (filledEl) filledEl.textContent = target;
      if (barEl)    barEl.style.width    = Math.min((target / TOTAL_NEEDED) * 100, 100) + '%';
      if (spotsEl)  spotsEl.textContent  = Math.max(0, TOTAL_NEEDED - target);
    }
  }, duration / steps);
}

// ── ИНИЦИАЛИЗАЦИЯ ПРОГРЕСС-БАРА ───────────────────────────
let currentCount = 0; // для плавного обновления без скачков

(async function initCounter() {
  const totalEl = document.getElementById('progress-total');
  const noteEl  = document.getElementById('progress-note');

  if (totalEl) totalEl.textContent = TOTAL_NEEDED;
  if (noteEl)  noteEl.textContent  =
    'необходимо отправить эту задачку до 15 апреля. а чем раньше, тем лучше!';

  // Сначала показываем запасное значение
  setTimeout(() => {
    animateCounter(FALLBACK_COUNT, 0);
    currentCount = FALLBACK_COUNT;
  }, 500);

  // Пробуем загрузить реальные данные
  const real = await fetchRealCount();
  if (real !== null && real !== currentCount) {
    setTimeout(() => {
      animateCounter(real, currentCount);
      currentCount = real;
      markLive(); // показываем «live»-индикатор
    }, 1200);
  }

  // Автообновление каждые 5 минут
  setInterval(async () => {
    const updated = await fetchRealCount();
    if (updated !== null && updated !== currentCount) {
      animateCounter(updated, currentCount);
      currentCount = updated;
    }
  }, 5 * 60 * 1000);
})();

// Показываем «live»-бейдж рядом с «Набрано участников»
function markLive() {
  const progressInfo = document.querySelector('.progress-info');
  if (!progressInfo || progressInfo.querySelector('.live-badge')) return;

  const badge = document.createElement('span');
  badge.className = 'live-badge';
  badge.innerHTML = `
    <span class="live-dot" aria-hidden="true"></span>
    live
  `;
  badge.title = 'Данные обновляются автоматически';
  progressInfo.querySelector('span:first-child').appendChild(badge);
}

// ── ПЛАВНОЕ ПОЯВЛЕНИЕ СЕКЦИЙ ──────────────────────────────
(function () {
  if (!('IntersectionObserver' in window)) return;

  const elements = document.querySelectorAll(
    '.about-card, .step, .share-box, .form-cta-card, .progress-wrap'
  );

  elements.forEach(el => {
    el.style.opacity   = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = 'opacity 0.55s cubic-bezier(0.16,1,0.3,1), transform 0.55s cubic-bezier(0.16,1,0.3,1)';
  });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (!entry.isIntersecting) return;
      setTimeout(() => {
        entry.target.style.opacity   = '1';
        entry.target.style.transform = 'translateY(0)';
      }, i * 60);
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12 });

  elements.forEach(el => observer.observe(el));
})();

// ── SCROLL-DRIVEN ГРАДИЕНТ ──────────────────────────────
(function () {
  const root = document.documentElement;
  let ticking = false;

  function updateGradient() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const p = Math.min(window.scrollY / maxScroll, 1);

    // Блоб 1: янтарный, правый-верх → левый-низ
    root.style.setProperty('--gx1', (85 - p * 75).toFixed(1));
    root.style.setProperty('--gy1', (-5  + p * 60).toFixed(1));

    // Блоб 2: терракотовый, левый-низ → правый-верх
    root.style.setProperty('--gx2', (10  + p * 75).toFixed(1));
    root.style.setProperty('--gy2', (90  - p * 75).toFixed(1));

    // Блоб 3: осциллирует по центру
    root.style.setProperty('--gx3', (55 + Math.sin(p * Math.PI * 1.5) * 25).toFixed(1));
    root.style.setProperty('--gy3', (45 + p * 55).toFixed(1));

    ticking = false;
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(updateGradient);
      ticking = true;
    }
  }, { passive: true });

  // Запуск при лоаде
  updateGradient();
})();

// ── КНОПКИ ШЕРА ───────────────────────────────────────────
function shareToTelegram() {
  const url = 'https://t.me/share/url?url=' + encodeURIComponent(PAGE_URL) +
              '&text=' + encodeURIComponent(SHARE_TEXT);
  window.open(url, '_blank', 'noopener,noreferrer,width=600,height=500');
}

function shareToVK() {
  const url = 'https://vk.com/share.php?url=' + encodeURIComponent(PAGE_URL) +
              '&title=' + encodeURIComponent(SHARE_TEXT);
  window.open(url, '_blank', 'noopener,noreferrer,width=600,height=500');
}

function shareToWhatsApp() {
  const url = 'https://wa.me/?text=' + encodeURIComponent(SHARE_TEXT + ' ' + PAGE_URL);
  window.open(url, '_blank', 'noopener,noreferrer,width=600,height=500');
}

function copyLink() {
  const btn = document.getElementById('copy-btn');

  const doCopy = (text) => {
    if (navigator.clipboard) return navigator.clipboard.writeText(text);
    const el = document.createElement('textarea');
    el.value = text;
    el.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(el);
    el.select();
    document.execCommand('copy');
    document.body.removeChild(el);
    return Promise.resolve();
  };

  doCopy(PAGE_URL).then(() => {
    if (!btn) return;
    const originalHTML = btn.innerHTML;
    btn.classList.add('copied');
    btn.innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        <polyline points="20 6 9 17 4 12"/>
      </svg>
      Скопировано!
    `;
    setTimeout(() => {
      btn.classList.remove('copied');
      btn.innerHTML = originalHTML;
    }, 2200);
  }).catch(() => {
    alert('Ссылка: ' + PAGE_URL);
  });
}
