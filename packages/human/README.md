# `@automovie/human`

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/@automovie/human.svg)](https://www.npmjs.com/package/@automovie/human) [![NPM Downloads](https://img.shields.io/npm/dm/@automovie/human.svg)](https://www.npmjs.com/package/@automovie/human) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://samchon.github.io/automovie/docs/)

Builds a person's body from measurements: the skeleton, the surfaces that touch the world and the body's proportions. AutoMovie draws this body as the polygon man.

A production made by `npx automovie create` already depends on this package. Install it yourself to build bodies for your own motion or drawing code.

## Example

Build a body from a person's measurements.

```ts
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type { IAutoMovieHumanParameters } from "@automovie/interface";

declare const params: IAutoMovieHumanParameters; // measurements in millimetres

const body = AutoMovieHumanCanonicalBody.prepare(params, {
  id: "a",
  mass: 78, // kilograms
});
```

`@automovie/motions` performs actions on this body, and `@automovie/render` draws it.

## Learn more

Where to see and read more.

- [Staging in 3D](https://samchon.github.io/automovie/docs/film/staging/): how people and objects are built
- [API Documents](https://samchon.github.io/automovie/api/modules/_automovie_human.html)
