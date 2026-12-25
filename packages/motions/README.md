# `@automovie/motions`

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/@automovie/motions.svg)](https://www.npmjs.com/package/@automovie/motions) [![NPM Downloads](https://img.shields.io/npm/dm/@automovie/motions.svg)](https://www.npmjs.com/package/@automovie/motions) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://automovie.dev/docs/)

Declares acts of people, animals, vehicles and things, such as a walk, a grip or a push. An act states contacts, places, ways and moments. [`@automovie/compiler`](https://www.npmjs.com/package/@automovie/compiler) finds a motion for the bodies of the staging and reports what it could not reach.

A production made by `npx automovie create` already depends on both packages. Install them yourself to declare acts in your own program.

## Example

Walk two metres, then point at something for two seconds.

```ts
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieInstantReference,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import { AutoMovieMotionSign, AutoMovieMotionWalk } from "@automovie/motions";

/** `ana` is the id of a person who stands on a level floor at `start`. */
export function arrives(
  location: IAutoMovieCompilerLocation, // where findings point
  start: IAutoMovieInstantReference,
): readonly IAutoMovieStagingStatement[] {
  const there: IAutoMovieInstantReference = { type: "instant", id: "ana walks/end" };
  return [
    AutoMovieMotionWalk.walk({
      id: "ana walks",
      location,
      from: start,
      body: "ana",
      steps: AutoMovieMotionWalk.along({ points: [{ z: 2 }], step: 0.6 }), // metres
      by: "scene",
      seconds: 0.55, // from one landing to the next
    }),
    AutoMovieMotionSign.point({
      id: "ana points",
      location,
      from: there,
      body: "ana",
      side: "right",
      toward: {
        type: "offset",
        from: { type: "world" },
        by: { position: { x: 0, y: 1.5, z: 5 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      lasts: 2,
      back: null, // the arm stays up
    }),
  ];
}
```

Each act returns a group of statements with named moments, such as `ana walks/end`, from which the next act can count. Put the groups into the `statements` of an `IAutoMovieStaging` beside its bodies, and give the staging to `AutoMovieCompilerStaging.compile`. In a production made by `npx automovie create`, `src/examples/stage.ts` builds such a staging.

## Learn more

The [API documents](https://automovie.dev/api/modules/_automovie_motions.html) list every act and its parameters.
