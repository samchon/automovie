# AutoMovie

<!-- Banner: a screenplay passage, its 3D staging and the video drawn from it. -->

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/automovie.svg)](https://www.npmjs.com/package/automovie) [![NPM Downloads](https://img.shields.io/npm/dm/automovie.svg)](https://www.npmjs.com/package/automovie) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://samchon.github.io/automovie/docs/)

AutoMovie, a 3D film production tool for coding agents.

Tell your coding agent the story you want, and it writes the screenplay with you. It researches what the film shows, settles the characters, places and props, and writes the screenplay scene by scene, checking each scene before you read it.

Then it makes the film. It stages the screenplay in 3D, with every person, object, motion and camera written as TypeScript, and renders it. Keep the render as the finished film, or hand it to a video diffusion model as a motion hint.

<!-- Hero: a screenplay passage beside the take it stages and a frame of the video. -->

## How a film is made

Each stage builds on the stages before it, and cites them.

```mermaid
flowchart TB
  decisions["Your decisions"] --> brief["Brief"]
  principles["Principles"] --> brief
  principles --> screenplay
  principles --> code
  brief --> screenplay["Screenplay"]
  brief --> code["3D film code"]
  screenplay --> code
  code -.->|render| film["Film"]
  code -.->|render| hint["Motion hint"]
  hint -.->|video diffusion| film
```

- Your decisions: what you want, and what you leave to the agent.
- Principles: the questions each stage must answer.
- Brief: each character, place, important prop and rule the story relies on.
- Screenplay: what the audience sees and hears, scene by scene.
- 3D film code: the people, sets, motion and cameras, in TypeScript.
- Motion hint: the 3D film rendered for a video diffusion model.

You choose where the work stops: the screenplay, the motion hint or the finished film.

## The screenplay

Written with you, and checked scene by scene.

The agent asks what you want to decide and decides the rest. It studies how practitioners perform what the film shows, such as a sport or a craft, before writing about it.

Each scene must answer written questions that name the faults of AI writing:

| Question | Looks for |
| --- | --- |
| Speech yield | Speakers explaining what both already know, theme declarations |
| Reads as written | Closing maxims, balanced summaries, thoughts that repeat a visible emotion |
| Voice distribution | A tactic or tone that erases the differences between speakers |
| Beat decisions | Position or possession a later beat depends on but the text does not track |

- An agent that did not write the scene answers each question from the finished text.
- What it cannot answer truthfully goes back to the writer.
- `pnpm run evidence` fails while a question has no answer, or one of your decisions is cited by nothing.
- A reviewer that did not write the scene then reads it as its audience would.

## The film

Staged in 3D as TypeScript, then rendered.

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

In this abridged excerpt of the [goodnight](https://samchon.github.io/automovie/scenes/goodnight/) scene study, the child waves 0.3 seconds after the parent's wave begins.

- AutoMovie computes each action on the body that performs it, so the same code renders the same frames.
- People are the polygon man, plain blocks over a human skeleton; objects are simple shapes.
- You watch the film and give notes; the agent fixes the screenplay or the code that caused the problem.
- Rendered directly, people, objects and sets can take detail after the motion is accepted.
- As a motion hint, the film carries the guide channels your video diffusion model accepts, such as pose, depth and masks, and the model draws faces, clothes and surfaces.

## Setup

Create a production, then open it in your coding agent.

You need Node.js 22.23.2 or later, pnpm, Git, and a coding agent that reads `AGENTS.md` and starts subagents, such as Claude Code or Codex.

```bash
npx automovie create my-film
cd my-film
pnpm install
pnpm run review:setup
pnpm run dev
```

- `review:setup` installs the browser and encoder that stills and videos use.
- `dev` serves the page that plays your films.
- Open `my-film` in your coding agent and tell it the film you want.

If you have never used a terminal, [Setup](https://samchon.github.io/automovie/docs/setup/) walks through each step.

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
