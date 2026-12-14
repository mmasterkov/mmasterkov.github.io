const stack = [
 ['PHP','php'],['Symfony','symfony'],['1С-Битрикс',null],['JavaScript','javascript'],['TypeScript','typescript'],['React','react'],['Vite','vite'],['Node.js','nodedotjs'],['Express','express'],['Python','python'],['FastAPI','fastapi'],['PostgreSQL','postgresql'],['MySQL','mysql'],['Redis','redis'],['ClickHouse','clickhouse'],['Docker','docker'],['Git','git']
];
for (const [label, slug] of stack) {
  const item = document.createElement('li');
  if (slug) {
    const icon = document.createElement('img');
    icon.src = 'assets/icons/' + slug + '.svg';
    icon.alt = '';
    item.append(icon);
  } else {
    const mark = document.createElement('b');
    mark.textContent = '1С';
    mark.setAttribute('aria-hidden', 'true');
    item.append(mark);
  }
  item.append(label);
  document.querySelector('.badges').append(item);
}

const dialog = document.querySelector('#case-dialog');
const template = document.querySelector('#case-template');
let activeProject;
let currentSlide = 0;
const slideImage = dialog.querySelector('.slide-image');
const slideLink = dialog.querySelector('.slide-link');
const thumbs = dialog.querySelector('.thumbs');
const arrows = dialog.querySelector('.slide-buttons');

const cardObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('is-entering');
    cardObserver.unobserve(entry.target);
  }
}, {threshold: 0.08}) : null;

slideImage.addEventListener('load', () => {
  if (dialog.open) slideImage.classList.add('is-entering');
});

function setCover(element, project) {
  const image = new Image();
  const cover = project.cover;
  if (cover?.position) {
    image.style.objectFit = 'cover';
    image.style.objectPosition = cover.position;
  }
  if (cover?.background) element.style.backgroundColor = cover.background;
  image.src = project.gallery[0].file;
  image.alt = '';
  image.decoding = 'async';
  image.loading = 'lazy';
  element.replaceChildren(image);
}

function showSlide(index) {
  const slides = activeProject.gallery;
  currentSlide = (index + slides.length) % slides.length;
  const slide = slides[currentSlide];
  if (slideImage.getAttribute('src') !== slide.file) {
    slideImage.classList.remove('is-entering');
    slideImage.src = slide.file;
  }
  slideImage.alt = slide.caption;
  slideLink.href = slide.file;
  dialog.querySelector('.slide-count').textContent = slides.length > 1 ? (currentSlide + 1) + ' / ' + slides.length : '';
  dialog.querySelector('.slide-caption').textContent = slide.caption;
  dialog.querySelector('.slide-kind').textContent = slide.kind;
  Array.from(thumbs.children).forEach((button, i) => button.setAttribute('aria-current', String(i === currentSlide)));
}

function showProject(project) {
  activeProject = project;
  dialog.querySelector('.kind').textContent = project.category;
  dialog.querySelector('h2').textContent = project.name;
  dialog.querySelector('.about-project').textContent = project.about;
  const list = dialog.querySelector('.project-tasks');
  const tasks = project.tasks.length ? project.tasks : [project.summary];
  list.replaceChildren(...tasks.map(task => {
    const item = document.createElement('li');
    item.textContent = task;
    return item;
  }));
  const multiple = project.gallery.length > 1;
  arrows.hidden = thumbs.hidden = !multiple;
  thumbs.replaceChildren();
  if (multiple) project.gallery.forEach((slide, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', 'Кадр ' + (i + 1) + '. ' + slide.caption);
    const image = new Image();
    image.src = slide.file;
    image.alt = '';
    button.append(image);
    button.addEventListener('click', () => showSlide(i));
    thumbs.append(button);
  });
  showSlide(0);
  dialog.showModal();
  dialog.querySelector('.detail-scroll').scrollTop = 0;
}

arrows.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (button) showSlide(currentSlide + Number(button.dataset.step));
});
dialog.addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || activeProject.gallery.length < 2) return;
  event.preventDefault();
  showSlide(currentSlide + (event.key === 'ArrowLeft' ? -1 : 1));
  if (thumbs.contains(document.activeElement)) thumbs.children[currentSlide].focus();
});
let touchStart;
slideLink.addEventListener('touchstart', event => {
  touchStart = event.touches.length === 1 ? event.touches[0] : null;
}, {passive:true});
slideLink.addEventListener('touchend', event => {
  if (!touchStart || activeProject.gallery.length < 2) return;
  const dx = event.changedTouches[0].clientX - touchStart.clientX;
  const dy = event.changedTouches[0].clientY - touchStart.clientY;
  touchStart = null;
  if (Math.abs(dx) < 40 || Math.abs(dy) >= Math.abs(dx)) return;
  event.preventDefault();
  showSlide(currentSlide + (dx < 0 ? 1 : -1));
}, {passive:false});
slideLink.addEventListener('touchcancel', () => { touchStart = null; });
function appendProject(project) {
  const card = template.content.cloneNode(true);
  for (const [selector, text] of [['.kind', project.category], ['.case-name', project.name], ['.task', project.summary], ['.tools', project.tools]]) {
    card.querySelector(selector).textContent = text;
  }
  setCover(card.querySelector('.cover'), project);
  const open = card.querySelector('button');
  const [first] = project.gallery;
  if (first.concept) {
    const label = document.createElement('span');
    label.className = 'concept-label';
    label.textContent = first.kind;
    card.querySelector('.kind').append(label);
  }
  open.setAttribute('aria-label', 'Открыть проект: ' + project.name + (first.concept ? '. ' + first.kind : ''));
  open.addEventListener('click', () => showProject(project));
  const article = card.querySelector('.case');
  gallery.append(card);
  cardObserver?.observe(article);
}
const field = document.querySelector('#project-field');
const gallery = document.querySelector('.case-grid');
const more = document.querySelector('.more');
const status = document.querySelector('.catalog-status');
for (const category of new Set(projects.map(project => project.category))) {
  field.add(new Option(category, category));
}
let selection;
let shown;
function showNext(count, focusFirst = false) {
  const start = shown;
  const next = selection.slice(start, start + count);
  next.forEach(appendProject);
  shown += next.length;
  status.textContent = shown + ' из ' + selection.length;
  more.hidden = shown === selection.length;
  if (focusFirst && next.length) gallery.children[start].querySelector('button').focus();
}
function updateSelection() {
  selection = projects.filter(project => !field.value || field.value === project.category);
  cardObserver?.disconnect();
  gallery.replaceChildren();
  shown = 0;
  showNext(8);
}
field.addEventListener('change', updateSelection);
more.addEventListener('click', () => showNext(8, true));
updateSelection();
dialog.querySelector('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
const form = document.querySelector('form');
dialog.querySelector('.to-contact').addEventListener('click', () => {
  dialog.close();
  if (!form.elements.project.value.trim()) form.elements.project.value = 'Интересует задача, похожая на проект «' + activeProject.name + '».';
  location.hash = 'contact';
  form.elements.contact.focus({preventScroll:true});
});
form.addEventListener('submit', event => {
  event.preventDefault();
  form.querySelector('output').textContent = 'Форма пока работает в демонстрационном режиме. Сообщение не отправлено.';
});
