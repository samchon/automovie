# AutoMovie

<!-- Banner: a screenplay passage, its 3D staging and the video drawn from it. -->

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/automovie.svg)](https://www.npmjs.com/package/automovie) [![NPM Downloads](https://img.shields.io/npm/dm/automovie.svg)](https://www.npmjs.com/package/automovie) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://samchon.github.io/automovie/docs/)

AutoMovie, a 3D film production tool for coding agents.

Tell your coding agent the story you want, and it writes the screenplay with you. It researches what the film shows, settles the characters, places and props, and writes the screenplay scene by scene.

Then it makes the film. It stages the screenplay in 3D, renders it, and either keeps the render as the finished film or hands it to a video diffusion model, which draws the picture over its motion.

<!-- Hero: a screenplay passage beside the take it stages and a frame of the video. -->

## Workflow

The story is written in layers, then staged and rendered.

```mermaid
flowchart TB
  you([Your idea]) --> story
  subgraph story["Story"]
    direction LR
    settings["Settings"] --> treatments["Treatments"] --> scripts["Scripts"] --> screenplay["Screenplay"]
  end
  subgraph video["Video"]
    direction LR
    animation["3D animation"] -->|render| hint["Motion hint"] -->|video diffusion| final(["Final film"])
    animation -->|detail| detailed["Detailed 3D"] -->|render| final
  end
  story --> video
```

### Story

Each layer cites the layer above it, and the Evidence check fails while any of it goes uncited.

- Settings: the world and its rules, the cast, the sets, the camera style and the sound.
- Treatments: the events, their causes and effects, and when each secret is revealed.
- Scripts: the first draft of each scene, grouped into episodes or parts.
- Screenplay: what the audience sees and hears, scene by scene.

A short film replaces the settings, treatments and scripts with a single brief.

### Video

The screenplay is staged in 3D from ready-made actions and objects, then rendered.

- 3D animation: every person, object, motion and camera of the film, written as TypeScript.
  - People: block figures over a human skeleton, performing actions such as walking, sitting or punching.
  - Objects: simple shapes of everything the scenes use, from chairs to cars and horses.
- Final film: made one of two ways.
  - Video diffusion: the 3D animation is rendered as it is, as a motion hint, and a video diffusion model draws the picture over it.
  - Detailed 3D: the same animation takes realistic people and detailed objects, and is rendered directly.

## Setup

Create a production, the folder of one film, and open it in your coding agent.

```bash
npx automovie create my-film
cd my-film
pnpm install
pnpm run dev
```

You need Node.js 22.23.2 or later, pnpm, Git, and a coding agent that reads `AGENTS.md` and starts subagents, such as Claude Code or Codex. `dev` opens a page that plays your films. If you have never used a terminal, [Setup](https://samchon.github.io/automovie/docs/setup/) walks through each step.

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

## Sponsors

[![Sponsors](https://raw.githubusercontent.com/samchon/sponsor-images/refs/heads/master/public/circle.svg)](https://github.com/sponsors/samchon)

Thanks for your support.

Your [donation](https://github.com/sponsors/samchon) encourages AutoMovie development.
