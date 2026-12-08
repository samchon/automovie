# AutoMovie

<!-- Banner: a screenplay passage, its 3D staging and the video drawn from it. -->

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/automovie.svg)](https://www.npmjs.com/package/automovie) [![NPM Downloads](https://img.shields.io/npm/dm/automovie.svg)](https://www.npmjs.com/package/automovie) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://samchon.github.io/automovie/docs/)

Make a film with your coding agent. You tell it the story; it writes the screenplay, stages it in 3D and turns it into a video.

- **Screenplay**: what you decide in conversation becomes the screenplay, and every scene answers for those decisions.
- **3D staging**: every action is code computed on the bodies and objects of the scene, so the same code plays the same film.
- **Video**: hand your video model the motion hint, or render the 3D film directly.

<!-- Hero: a screenplay passage beside the take it stages and a frame of the video. -->

A video model given only a prompt decides the motion itself. It cannot put a fist on a jaw at 4.2 seconds or keep both feet on the floor through a turn. AutoMovie computes those facts in a 3D scene first, and the video model draws the picture from them.

The 3D scene is computed from the screenplay, so the screenplay must decide every action. An AI writer left alone explains feelings, repeats the point and forgets earlier facts. AutoMovie checks each scene against written questions that name those failures, answered by an agent that did not write the scene.

```ts
const kid = AutoMovieMotionHumanChain.subject("kid")
  .play({ name: "look", template: AutoMovieMotionHumanEveryday.look, params: {
      target: { kind: "person", subject: "par", region: "face" },
      cue: "seen",
      duration: 1,
    } })
  // ...
  .play({ name: "gesture", template: AutoMovieMotionHumanEveryday.gesture, params: { kind: "wave", hand: "left" } })
  .sync({ of: "goodnight-wave", event: "strokeStart", offset: 0.3 });
```

The agent stages a scene like this abridged excerpt: the child looks at the parent's face, then waves with the left hand 0.3 seconds after the parent's wave begins. The [goodnight](https://samchon.github.io/automovie/scenes/goodnight/) scene study plays it beside its whole code.

## Setup

You need Node.js 22.23.2 or later, pnpm, Git, and a coding agent that reads `AGENTS.md` and can start subagents, such as Claude Code or Codex.

```bash
npx automovie create my-film
cd my-film
pnpm install
pnpm run review:setup
pnpm run dev
```

`review:setup` installs the browser and encoder that stills and videos use, and `dev` serves the page that plays your films. Open `my-film` in your coding agent and tell it the film you want. It asks what you want to decide before it writes.

If you have never used a terminal, [Setup](https://samchon.github.io/automovie/docs/setup/) walks through each step on Windows, macOS and Linux.

## Guide Documents

Check out the documents on the [website](https://samchon.github.io/automovie/docs/):

### 🏠 Home

- [Introduction](https://samchon.github.io/automovie/docs/)
- [Setup](https://samchon.github.io/automovie/docs/setup/)
  - [Several films](https://samchon.github.io/automovie/docs/setup/workspace/)
- [How AutoMovie works](https://samchon.github.io/automovie/docs/how-it-works/)

### 🎬 Making a film

- [Your first film](https://samchon.github.io/automovie/docs/first-film/)
- The screenplay
  - [Deciding the story](https://samchon.github.io/automovie/docs/screenplay/conversation/)
  - [How the agent writes](https://samchon.github.io/automovie/docs/screenplay/writing/)
  - [Evidence](https://samchon.github.io/automovie/docs/screenplay/evidence/)
  - [Independent review](https://samchon.github.io/automovie/docs/screenplay/review/)
  - [Reading the screenplay](https://samchon.github.io/automovie/docs/screenplay/reading/)
- The film
  - [Staging in 3D](https://samchon.github.io/automovie/docs/film/staging/)
  - [Watching and notes](https://samchon.github.io/automovie/docs/film/watching/)
- The video
  - [The motion hint](https://samchon.github.io/automovie/docs/video/motion-hint/)
  - [Generating the video](https://samchon.github.io/automovie/docs/video/generation/)
  - [Rendering directly](https://samchon.github.io/automovie/docs/video/rendering/)
- [FAQ](https://samchon.github.io/automovie/docs/faq/)

### 🔗 Appendix

- [Gallery](https://samchon.github.io/automovie/gallery/)
  - [Scene studies](https://samchon.github.io/automovie/scenes/)
  - [Motions](https://samchon.github.io/automovie/motions/)
  - [Archetypes](https://samchon.github.io/automovie/archetypes/)
- [⇲ API Documents](https://samchon.github.io/automovie/api/)
- [⇲ Example productions](https://github.com/samchon/automovie-examples)

## Sponsors

[![Sponsors](https://raw.githubusercontent.com/samchon/sponsor-images/refs/heads/master/public/circle.svg)](https://github.com/sponsors/samchon)

Thanks for your support.

Your [donation](https://github.com/sponsors/samchon) encourages AutoMovie development.

## References

- Checks: [`@wrtnlabs/evidence`](https://github.com/wrtnlabs/evidence) and [`ttsc`](https://github.com/samchon/ttsc)
- Drawing: [`three.js`](https://github.com/mrdoob/three.js)
- Inspector and capture: [`vite`](https://github.com/vitejs/vite) and [`playwright`](https://github.com/microsoft/playwright)
