# `@automovie/motions`

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/@automovie/motions.svg)](https://www.npmjs.com/package/@automovie/motions) [![NPM Downloads](https://img.shields.io/npm/dm/@automovie/motions.svg)](https://www.npmjs.com/package/@automovie/motions) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://automovie.dev/docs/)

Plans actions for people, animals, vehicles and props. For a person, the package fits actions such as `walk` and `gesture` to the performer's body, skill and seed. Read the resulting pose at any second of the film.

A production made by `npx automovie create` already depends on this package. Install it yourself to perform actions in your own program.

## Example

Walk two metres, pause for one second, then wave. Compile the pause once. Each time the chain plays it, the action uses the posture the performer entered with.

```ts
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type { IAutoMovieHumanParameters } from "@automovie/interface";
import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";

declare const params: IAutoMovieHumanParameters; // the person's measurements

const hold = AutoMovieMotionCompiler.human<"hold">({
  type: "human",
  timing: {
    type: "sequence",
    props: { phases: [{ name: "hold", length: 1, still: true }] },
  },
  base: { type: "entered", props: {} },
  parts: [],
  policy: {},
});

const body = AutoMovieHumanCanonicalBody.prepare(params, { id: "a", mass: 78 });
const result = AutoMovieMotionHumanPerformance.prepare({
  seed: "lobby",
  performers: [
    {
      subject: "a",
      body: AutoMovieMotionHumanBody.create(
        body.skeleton,
        body.profile,
        body.anthropometry,
      ),
      at: { x: 0, y: 0, z: 0 }, // metres
      yaw: 0, // degrees about +Y; 0 faces +Z
      proficiency: { type: "level", level: "trained" },
    },
  ],
  composition: AutoMovieMotionHumanChain.subject("a")
    .play({
      name: "walk",
      template: AutoMovieMotionHumanGait.walk,
      params: { to: { x: 0, y: 0, z: 2 } },
    })
    .play({ name: "hold", template: hold, params: {} })
    .play({
      name: "wave",
      template: AutoMovieMotionHumanEveryday.gesture,
      params: { kind: "wave", count: 3 },
    }).node,
});
for (const warning of result.warnings ?? []) console.warn(warning.reason);
if (result.success) {
  const pose = result.value.pose("a")(1.5);
  console.log(pose.root);
} else {
  for (const error of result.errors) console.error(error.path, error.fix);
}
```

When an action cannot be performed, `result.value` still provides playback for inspection. It can omit actions or events. Fix the reported errors before using the take. Structural mistakes such as duplicate subject IDs throw during preparation.

## Compile a ball's flight

You can write a plain motion definition or use `AutoMovieMotionFactory` to refer to earlier calculations by their returned handles. Both forms have the same semantics. This example asks for the first contact with a plane and the flight after the bounce.

```ts
import { AutoMovieMotionCompiler, AutoMovieMotionFactory } from "@automovie/motions";

const practice = AutoMovieMotionFactory.scope("practice", {
  ball: "flightLaunch",
  platform: "flightPlane",
  material: "flightBounce",
});
const drop = practice.solve("drop", { type: "flightLaunch", launch: "ball" });
const hit = practice.solve("meet", {
  type: "flightImpact", flight: drop, plane: "platform",
});
const rebound = practice.solve("rebound", {
  type: "flightContinuation", impact: hit, bounce: "material",
});
const program = { roots: [practice.define(hit, rebound)] };
const plan = AutoMovieMotionCompiler.compile(program);
if (!plan.success)
  for (const error of plan.errors) console.error(error.path, error.reason);
```

Compilation checks the declaration. Supply the ball, platform and material to `plan.value.bind` after a successful compile. The results follow the order passed to `define`. A valid declaration can still describe a flight that misses the plane.

## Hang cloth from a moving body

Declare a skirt or a cape with the garment and its wearer. The cloth's anchors attach it to the wearer's bones. No compiler service computes this movement yet.

```ts
import { AutoMovieMotionGarmentPose } from "@automovie/motions";

const swing = AutoMovieMotionGarmentPose.follow({ cloth: skirt, wearer: "alice" });
```

To play fitted poses you already have, record each garment with `AutoMovieMotionGarmentPose.prepare`. Bind the histories to the film's `softPropsAt` with `AutoMovieRenderGarment.prepare(layers)` from `@automovie/render`, or [export one second](../exchange/docs/export.md#snapshot-fitted-garments).

## Learn more

[Motions](https://automovie.dev/motions/) plays every action, and the [scene studies](https://automovie.dev/scenes/) show actions composed into scenes beside their code. The [API documents](https://automovie.dev/api/modules/_automovie_motions.html) list every template and its parameters.
