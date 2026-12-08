# AutoMovie

<!-- Banner: a screenplay passage, its 3D staging and the video drawn from it. -->

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/automovie.svg)](https://www.npmjs.com/package/automovie) [![NPM Downloads](https://img.shields.io/npm/dm/automovie.svg)](https://www.npmjs.com/package/automovie) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://samchon.github.io/automovie/docs/)

Compute every movement in 3D first; let the video model only draw.

Given only a prompt, a video model also decides who moves where, what they touch and when. AutoMovie decides those first: your coding agent writes the screenplay with you, stages it as 3D code, and hands the video model a motion hint.

<!-- Hero: a screenplay passage beside the take it stages and a frame of the video. -->

## How a film is made

Each stage cites what it realizes.

```mermaid
flowchart TB
  decisions["Your decisions"] --> brief["Brief"]
  principles["Principles"] --> brief
  principles --> screenplay
  principles --> code
  brief --> screenplay["Screenplay"]
  brief --> code["3D film code"]
  screenplay --> code
  code -.->|render| hint["Motion hint"]
  hint -.->|video model| video["Video"]
  code -.->|direct render| video
```

- Your decisions: what you want, and what you leave to the agent.
- Principles: the checklists each stage answers, such as the screenplay's writing faults.
- Brief: each character, place, important prop and rule the story relies on.
- Screenplay: what the audience sees and hears, scene by scene.
- 3D film code: the bodies, sets, motion and cameras, in TypeScript.
- Motion hint: the 3D film rendered for a video model.

A solid arrow is a citation the Evidence check enforces. You choose where the work stops: the screenplay, the motion hint or the finished video.

## Evidence

Written questions every stage must answer.

| Question | Looks for |
| --- | --- |
| Speech yield | Speakers explaining what both already know, theme declarations |
| Reads as written | Closing maxims, balanced summaries, thoughts that repeat a visible emotion |
| Voice distribution | A tactic or tone that erases the differences between speakers |
| Beat decisions | Position or possession a later beat depends on but the text does not track |

- `pnpm run evidence` fails until each question has a written answer.
- The check also fails while one of your decisions is cited by nothing.
- An agent that did not write the scene answers each question from the finished text.
- What it cannot answer truthfully goes back to the writer.
- A reviewer that did not write the scene then reads it as its audience would.

## The film is code

The screenplay, staged as TypeScript.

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

- AutoMovie computes each action on the body that performs it.
- People are the polygon man, plain blocks over a human skeleton; objects are simple shapes.
- The same code computes the same frames every time.
- You watch the film and give notes; the agent fixes the screenplay or the code that caused the problem.

## The motion hint

The 3D film, rendered for your video model.

- It holds the guide channels your model accepts: each figure's pose, each surface's depth and each subject's mask, aligned frame for frame.
- The video model draws faces, clothes and surfaces from reference images and a written description.
- Without a video model, the 3D film renders directly, with detail on people, objects and sets.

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
