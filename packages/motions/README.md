# `@automovie/motions`

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/@automovie/motions.svg)](https://www.npmjs.com/package/@automovie/motions) [![NPM Downloads](https://img.shields.io/npm/dm/@automovie/motions.svg)](https://www.npmjs.com/package/@automovie/motions) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://automovie.dev/docs/)

Declares actions for people, animals, vehicles and props, such as `walk` and `pointAt`. An action states its outcome. [`@automovie/compiler`](https://www.npmjs.com/package/@automovie/compiler) fits it to the performer's body and returns a reader of the pose at any second.

A production made by `npx automovie create` already depends on both packages. Install them yourself to perform actions in your own program.

## Example

Walk two metres, stand for one second, then point.

```ts
import { AutoMovieCompiler, AutoMoviePerformanceBuilder } from "@automovie/compiler";
import type { IAutoMovieHumanInput } from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanGait,
} from "@automovie/motions";

declare const ana: IAutoMovieHumanInput; // the person's measurements

const location = { file: "lobby.ts", line: 1, column: 1 }; // where errors point
const stage = new AutoMoviePerformanceBuilder({ id: "lobby", location });
stage.actor("ana", ana, {
  seed: "lobby",
  at: { x: 0, y: 0, z: 0 }, // metres
  yaw: 0, // degrees about +Y; 0 faces +Z
  actions: AutoMovieMotionHumanChain.subject("ana", location)
    .play(AutoMovieMotionHumanGait.walk({ to: { x: 0, y: 0, z: 2 } }))
    .play(AutoMovieMotionHumanEveryday.stand({ hold: 1 }))
    .play(AutoMovieMotionHumanEveryday.pointAt({
      side: "right",
      target: {
        type: "world",
        transform: {
          position: { x: 0, y: 1.5, z: 5 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      approach: 0.8, // seconds
      recovery: 0.6,
    })).actions,
});

const compiler = new AutoMovieCompiler();
const film = stage.compile(compiler);
if (film.success) {
  const shown = film.value.read({ filmSecond: 1.5 });
  if (shown.success) console.log(shown.value.performers[0]?.root);
} else {
  for (const error of film.errors) console.error(error.path, error.fix);
}
compiler.close(); // the reader stays valid
```

## Hang cloth from a moving body

State `AutoMovieMotionGarmentPose.follow({ cloth, wearer })` as the `soft` field of a garment prop. `cloth` is a cloth patch or a layer fitted to the wearer, and `wearer` is the performer's id. The compiler simulates the cloth over the wearer's motion.

To export the cloth at one second, see [fitted garments](../exchange/docs/export.md#snapshot-fitted-garments).

## Learn more

[Motions](https://automovie.dev/motions/) plays every action, and the [scene studies](https://automovie.dev/scenes/) show actions composed into scenes beside their code. The [API documents](https://automovie.dev/api/modules/_automovie_motions.html) list every template and its parameters.
