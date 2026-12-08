# AutoMovie

<!-- Banner: a screenplay passage, its 3D staging and the video drawn from it. -->

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/automovie.svg)](https://www.npmjs.com/package/automovie) [![NPM Downloads](https://img.shields.io/npm/dm/automovie.svg)](https://www.npmjs.com/package/automovie) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://samchon.github.io/automovie/docs/)

AutoMovie, a 3D film production tool for coding agents.

Tell your coding agent the story you want, and it writes the screenplay with you. It researches what the film shows, settles the characters, places and props, and writes the screenplay scene by scene.

Then it makes the film. It stages the screenplay in 3D, renders it, and either keeps the render as the finished film or hands it to a video diffusion model, which draws the picture over its motion.

<!-- Hero: a screenplay passage beside the take it stages and a frame of the video. -->

## How it works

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
    film3d["3D film"] --> diffusion["Video diffusion"] --> film(["Film"])
    film3d -.->|render directly| film
  end
  story --> video
```

Settings hold the world, its rules and its cast. Treatments order the events, scripts draft each scene, and the screenplay is what the audience sees and hears. Every episode of a series is written from the same settings and cites the facts it uses. A short film replaces the first three layers with a single brief.

Before you read a layer, an agent that did not write it checks it against written questions about the faults of AI writing, such as a line that explains what the scene already shows.

The 3D film is composed from AutoMovie's actions, such as [walk](https://samchon.github.io/automovie/motions/walk/), [sit](https://samchon.github.io/automovie/motions/sit/) or [punch](https://samchon.github.io/automovie/motions/punch/), and its [objects](https://samchon.github.io/automovie/archetypes/), from chairs to cars and horses. AutoMovie computes each action on the body that performs it, so the same film renders the same frames every time.

## Setup

Create a production, the folder of one film, and open it in your coding agent.

```bash
npx automovie create my-film
cd my-film
pnpm install
pnpm run review:setup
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
