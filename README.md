# AutoMovie

<!-- Banner: a screenplay passage, its 3D staging and the video drawn from it. -->

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/automovie.svg)](https://www.npmjs.com/package/automovie) [![NPM Downloads](https://img.shields.io/npm/dm/automovie.svg)](https://www.npmjs.com/package/automovie) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://samchon.github.io/automovie/docs/)

AutoMovie, a 3D film production tool for coding agents.

Tell your coding agent the story you want, and it writes the screenplay with you. It researches what the film shows, settles the characters, places and props, and writes the screenplay scene by scene, checking each scene before you read it.

Then it makes the film. It stages the screenplay in 3D, with every person, object, motion and camera written as TypeScript, and renders it. Keep the render as the finished film, or hand it to a video diffusion model as a motion hint.

<!-- Hero: a screenplay passage beside the take it stages and a frame of the video. -->

- **Long series**: settings fix the world, cast and rules once, and the treatments and scripts plan every episode against them before the screenplay is written.
- **Scenes from parts**: 160 actions and archetypes from props to buildings, vehicles and animals compose into almost any scene, from a conversation to a fight.

## How a film is made

The story is written in layers, then staged and rendered.

```mermaid
flowchart TB
  you([Your story]) --> settings
  subgraph story["Story"]
    direction LR
    settings["Settings"] --> treatments["Treatments"] --> scripts["Scripts"] --> screenplay["Screenplay"]
    settings --> scripts
    settings --> screenplay
  end
  subgraph video["Video"]
    direction LR
    film3d["3D film"] --> diffusion["Video diffusion"] --> film(["Film"])
    film3d -.->|render directly| film
  end
  story --> video
```

- Settings: the world and its rules, the cast, the sets, the camera style and the sound.
- Treatments: the events, their causes and effects, and when each secret is revealed.
- Scripts: the first draft of each scene, grouped into episodes or parts.
- Screenplay: what the audience sees and hears, scene by scene.
- 3D film: every person, object, motion and camera, written as TypeScript.
- Video diffusion: draws the finished picture over the 3D film's motion.

A short film skips the middle layers and goes from a brief to the screenplay. You choose where the work stops: the screenplay, the 3D film or the finished film.

## The screenplay

Written with you, and checked layer by layer.

The agent asks what you want to decide and decides the rest. It studies how practitioners perform what the film shows, such as a sport or a craft, before writing about it.

Every layer cites the layers above it, and must answer written questions that name the faults of AI writing:

| Question | Looks for |
| --- | --- |
| Speech yield | Speakers explaining what both already know, theme declarations |
| Reads as written | Closing maxims, balanced summaries, thoughts that repeat a visible emotion |
| Voice distribution | A tactic or tone that erases the differences between speakers |
| Beat decisions | Position or possession a later beat depends on but the text does not track |

- An agent that did not write the text answers each question from the finished text.
- `pnpm run evidence` fails while a question has no answer, or a decision of yours is cited by nothing.
- A reviewer that did not write the text then reads it as its audience would.
- A changed section loses its review until a reviewer reads it again.

## The film

Staged in 3D, then rendered.

- People are the polygon man, plain blocks over a human skeleton; objects come from the archetypes.
- The [motion engine](https://samchon.github.io/automovie/motions/) computes each action on the body that performs it, so the same code renders the same frames.
- The [scene studies](https://samchon.github.io/automovie/scenes/) show what the actions and archetypes compose.
- You watch the film and give notes; the agent fixes the screenplay or the staging that caused the problem.
- Rendered directly, people, objects and sets take detail after the motion is accepted.
- For video diffusion, the 3D film is rendered as the guide channels your model accepts, such as pose, depth and masks.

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
