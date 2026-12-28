# `@automovie/motions`

Compose actions as statements for a staging. A statement can name a target, a contact, a path or a time relative to another action. The [compiler](https://github.com/samchon/automovie/blob/master/packages/compiler/README.md) resolves those statements for the bodies in the scene.

The package root exports [primitives](src/primitives/index.ts) for individual requirements and [templates](src/templates/index.ts) for actions such as walking or directing attention. A template can combine primitives and other templates by referring to their named moments. Keep calculations out of both kinds of declaration and their helpers. An action can depend on particular sites and joints. `IAutoMovieMotionBody` lets you map those names to the parts of another rig. `AutoMovieMotionFrame` writes references to sites, places beside them and moments.

## Time an action to a footfall

In this example Ana walks toward Ben. Ben starts to look at her when her first foot lands. The staging supplies the bodies `ana` and `ben` and an instant named `start`.

```ts
import { AutoMovieMotionAttention, AutoMovieMotionWalk } from "@automovie/motions";

export const approach = AutoMovieMotionWalk.walk({
  id: "approach",
  from: { type: "instant", id: "start" },
  body: "ana",
  by: "scene",
  steps: [
    { side: "left", z: 0.4 },
    { side: "right", z: 0.8 },
    { side: "left", z: 0.8 },
  ],
  seconds: 0.6,
  loads: 0.35,
  shared: 0.22,
  lifts: 0.055,
  on: AutoMovieMotionWalk.ROLLS,
  arms: { swings: 0.25, out: 0.41, ahead: 0.07, back: 0.8 },
});

export const notice = AutoMovieMotionAttention.attend({
  id: "notice",
  from: { type: "instant", id: "approach/land1" },
  body: "ben",
  toward: { type: "body", body: "ana", frame: "head" },
  arrives: 0.25,
  follows: 0.2,
  lasts: null,
});
```

Put both groups in `staging.statements`. The landing positions are in metres from Ana's starting stance. Changing the step duration moves the start of Ben's action with the landing.

The [complete greeting](https://github.com/samchon/automovie/blob/master/packages/cli/scaffold/production/src/examples/greetingBeat.ts) also uses the end of the walk to start a nod. [Kinematics](https://github.com/samchon/automovie/blob/master/packages/kinematics/README.md) computes the timing and poses.
