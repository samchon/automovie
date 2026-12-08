# AutoMovie

<!-- Banner: a screenplay passage, its 3D staging and the video drawn from it. -->

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/automovie.svg)](https://www.npmjs.com/package/automovie) [![NPM Downloads](https://img.shields.io/npm/dm/automovie.svg)](https://www.npmjs.com/package/automovie) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://samchon.github.io/automovie/docs/)

A video model draws a convincing picture, but given only a prompt it also decides who moves where, what they touch and when. AutoMovie takes that decision away from it. Your coding agent writes the screenplay with you, computes every movement of the film in 3D from it, and hands the video model a motion hint, so the model only draws the picture.

<!-- Hero: a screenplay passage beside the take it stages and a frame of the video. -->

## How a film is made

```mermaid
flowchart LR
  you([You]) -->|story and decisions| decisions[Decisions]
  decisions --> research[Research]
  research --> brief[Brief]
  brief --> screenplay[Screenplay]
  screenplay --> film[3D film]
  film --> hint[Motion hint]
  hint -->|video model| video([Video])
  film -->|direct render| video
```

Each box is a set of files in your production folder. Up to the 3D film, each stage cites the parts of earlier stages it realizes: a screenplay beat cites the brief facts it depends on, and the code that stages the beat cites the beat. Your coding agent makes every stage, and another agent checks it before the next stage builds on it.

| Stage | Holds |
| --- | --- |
| Decisions | What you want, and what you leave to the agent |
| Research | How practitioners perform what the film shows, such as a sport or a craft |
| Brief | Each character, place, important prop and rule the story relies on |
| Screenplay | What the audience sees and hears, scene by scene |
| 3D film | The bodies, sets, motion and cameras, written in TypeScript |
| Motion hint | The 3D film rendered for a video model |

You choose where the work stops: at the screenplay, at the motion hint, or at the finished video.

## The screenplay and Evidence

The 3D film is computed from the screenplay, so the screenplay must decide every action. An AI writer left alone explains feelings, repeats the point and forgets earlier facts.

Evidence is the set of written questions every stage must answer, and the check that fails until each one has an answer. Each question names a fault and the cases where the same form is right:

| Question | Looks for |
| --- | --- |
| Speech yield | Speakers explaining what both already know, theme declarations, action repeated in words |
| Reads as written | Closing maxims, balanced summaries, thoughts that repeat a visible emotion |
| Voice distribution | A tactic, metaphor or tone that erases the differences between speakers |
| Beat decisions | Position, gaze or possession a later beat depends on but the text does not track |

An agent that did not write the scene answers each question for each scene, from the finished text, and returns what it cannot answer truthfully to the writer. `pnpm run evidence` fails while a decision is cited by nothing and nothing says why it does not apply, or while a question has no written answer. A reviewer that did not write the scene then reads it as its audience would.

## The film is code

The agent stages the accepted screenplay in TypeScript. Each person is the polygon man, a figure of plain blocks over a human skeleton, and each object is the simplest shape that identifies it. An action is a typed call that AutoMovie computes on that body:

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

In this abridged excerpt the child looks at the parent's face, then waves with the left hand 0.3 seconds after the parent's wave begins. The [goodnight](https://samchon.github.io/automovie/scenes/goodnight/) scene study plays it beside its whole code.

The same code computes the same frames every time. You watch the film at normal speed and tell the agent what to change, and the agent fixes the cause: the screenplay if a decision is missing, the code if the staging is wrong.

## The motion hint and the video

The motion hint is the whole 3D film rendered as video, with the guide channels your video model accepts, such as each figure's pose, each surface's depth or each subject's mask. Every channel comes from the same performance and camera, so they line up frame for frame. The video model draws faces, clothes and surfaces from reference images and a written description of the look.

You can also skip the video model and render the 3D film directly, with commissioned detail on the people, objects and sets.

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
