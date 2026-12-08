# `@automovie/motions`

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/@automovie/motions.svg)](https://www.npmjs.com/package/@automovie/motions) [![NPM Downloads](https://img.shields.io/npm/dm/@automovie/motions.svg)](https://www.npmjs.com/package/@automovie/motions) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://samchon.github.io/automovie/docs/)

Plans a person's actions on their body and reads the pose at any second of the film. An action is a template the package ships, such as `walk` or `gesture`, played with parameters; the package fits it to the performer's body, skill and seed.

A production made by `npx automovie create` already depends on this package. Install it yourself to perform actions in your own program.

## Example

Walk a person two metres, then wave.

```ts
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type { IAutoMovieHumanParameters } from "@automovie/interface";
import {
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";

declare const params: IAutoMovieHumanParameters; // the person's measurements

const body = AutoMovieHumanCanonicalBody.prepare(params, { id: "a", mass: 78 });
const take = new AutoMovieMotionHumanPerformance({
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
    .play({
      name: "wave",
      template: AutoMovieMotionHumanEveryday.gesture,
      params: { kind: "wave", count: 3 },
    }).node,
});
const pose = take.pose("a")(1.5);
```

A composition the body cannot perform throws an `AutoMovieMotionHumanRefusal` that names the value to change.

## Learn more

[Motions](https://samchon.github.io/automovie/motions/) plays every action, and the [scene studies](https://samchon.github.io/automovie/scenes/) show actions composed into scenes beside their code. The [API documents](https://samchon.github.io/automovie/api/modules/_automovie_motions.html) list every template and its parameters.
