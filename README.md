# AutoMovie

<!-- Banner: a screenplay passage, its 3D staging and the video drawn from it. -->

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/automovie.svg)](https://www.npmjs.com/package/automovie) [![NPM Downloads](https://img.shields.io/npm/dm/automovie.svg)](https://www.npmjs.com/package/automovie) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://automovie.dev/docs/)

AutoMovie, a 3D film production tool for coding agents.

Tell your coding agent the story you want, and it writes the screenplay with you. It studies how the people in your story would really look, move and act, settles the characters, places and props, and writes the screenplay scene by scene.

Then it makes the film. It stages the screenplay in 3D, and either renders it as the finished film or hands it to a video diffusion model as a motion hint.

- Screenplay
  - Well-structured and without contradictions, even for a series.
- 3D animation
  - Any action, from 400+ motion primitives and 200+ templates.
  - Any set, from 390+ object archetypes, from chairs to cars and horses.
  - Fast iteration in TypeScript, played back at once in the browser.
- Video diffusion
  - The same characters and places in every shot.
  - One generation per shot.

<!-- Hero: a screenplay passage beside the take it stages and a frame of the video. -->

## Workflow

From your idea to the final film.

```mermaid
flowchart TB
  you(("Your idea")) --> story
  subgraph story["Story"]
    direction LR
    settings["Settings"] --> treatments["Treatments"] --> scripts["Scripts"] --> screenplay["Screenplay"]
  end
  subgraph video["Video"]
    direction LR
    animation["3D animation"] -->|render| hint(["Motion hint"]) -->|video diffusion| final["Final film"]
    animation -->|refine| detailed(["Detailed 3D"]) -->|render| final
  end
  story --> video
```

### Story

The story is written in four layers, from the world down to the screenplay.

Each layer cites the facts it uses from the layers above. A short film replaces the settings, treatments and scripts with a single brief.

- Settings: the world and its rules, the cast, the sets, the camera style and the sound.
- Treatments: the events, their causes and effects, and when each secret is revealed.
- Scripts: the first draft of each scene, grouped into episodes or parts.
- Screenplay: what the audience sees and hears, scene by scene.

### Video

The screenplay becomes a 3D animation, and the animation becomes the film.

The agent stages each scene and renders it. You watch the render and give notes before the final film is made.

- 3D animation: every person, object, motion and camera of the film, written as TypeScript.
  - People: block figures over a human skeleton.
  - Objects: archetypes in simple shapes.
- Final film: made one of two ways.
  - Video diffusion: a model draws the picture over the plain render, the motion hint.
  - Detailed 3D: realistic people and detailed objects, rendered directly.

## Setup

Create a production, the folder of one film, and open it in your coding agent.

```bash
npx automovie create my-film
cd my-film
pnpm install
pnpm run dev
```

You need:

- pnpm and Git
- A coding agent that starts subagents, such as Claude Code or Codex

`dev` opens a page that plays your films. New to the terminal? [Setup](https://automovie.dev/docs/setup/) walks through each step.

New productions install `@automovie/host` with the SDK. For an older production, check the release with `pnpm exec automovie --version`.

- With an `automovie` catalog, add `@automovie/host` to that catalog in `pnpm-workspace.yaml` at the matching SDK version. Add `"@automovie/host": "catalog:automovie"` to the production's `devDependencies` and run `pnpm install` at the workspace root.
- Without a catalog, run `pnpm add -D @automovie/host@<version>` in the production folder, replacing `<version>` with that release.

New productions use `@automovie/exchange` to read media and write portable assets. When upgrading from `@automovie/ingest`, change the package name in imports, dependencies and the workspace catalog. Keep the `AutoMovieIngest*` operation names. The installed `@automovie/exchange` package includes the glTF and GLB guide in `docs/export.md`.

To preview a glTF or GLB delivery, create the [export module](packages/exchange/docs/export.md#run-the-production-command) and run `pnpm exec automovie export --module model.ts --preview` in the production folder. Review the reported losses before writing to a new directory.

## Guide Documents

Check out the documents on the [website](https://automovie.dev/docs/):

### 🏠 Home

- [Introduction](https://automovie.dev/docs/)
- [Setup](https://automovie.dev/docs/setup/)
  - [Several films](https://automovie.dev/docs/setup/workspace/)
- [How AutoMovie works](https://automovie.dev/docs/how-it-works/)

### 🎬 Making a film

- [Your first film](https://automovie.dev/docs/first-film/)
- The screenplay
  - [Deciding the story](https://automovie.dev/docs/screenplay/conversation/)
  - [How the agent writes](https://automovie.dev/docs/screenplay/writing/)
  - [Independent review](https://automovie.dev/docs/screenplay/review/)
  - [Reading the screenplay](https://automovie.dev/docs/screenplay/reading/)
- The film
  - [Staging in 3D](https://automovie.dev/docs/film/staging/)
  - [Watching and notes](https://automovie.dev/docs/film/watching/)
- The video
  - [The motion hint](https://automovie.dev/docs/video/motion-hint/)
  - [Generating the video](https://automovie.dev/docs/video/generation/)
  - [Rendering directly](https://automovie.dev/docs/video/rendering/)
- [FAQ](https://automovie.dev/docs/faq/)

### 🔗 Appendix

- [Gallery](https://automovie.dev/gallery/)
  - [Scene studies](https://automovie.dev/scenes/)
  - [Motions](https://automovie.dev/motions/)
  - [Archetypes](https://automovie.dev/archetypes/)
- [⇲ API Documents](https://automovie.dev/api/)

## Sponsors

[![Sponsors](https://raw.githubusercontent.com/samchon/sponsor-images/refs/heads/master/public/circle.svg)](https://github.com/sponsors/samchon)

Your [donation](https://github.com/sponsors/samchon) supports AutoMovie's development.

## References

- [`three.js`](https://threejs.org): a JavaScript 3D library for the web.
- [`ttsc`](https://github.com/samchon/ttsc): runs TypeScript with type checking.

## License

AutoMovie is released under the [MIT License](https://github.com/samchon/automovie/blob/master/LICENSE).
