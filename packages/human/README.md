# `@automovie/human`

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/@automovie/human.svg)](https://www.npmjs.com/package/@automovie/human) [![NPM Downloads](https://img.shields.io/npm/dm/@automovie/human.svg)](https://www.npmjs.com/package/@automovie/human) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://automovie.dev/docs/)

Builds a person's body from measurements: the skeleton, the surfaces that touch the world and the body's proportions. By default AutoMovie draws this body as a figure of plain blocks over its skeleton. The same parameters also generate a realistic skin.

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

[Staging in 3D](https://automovie.dev/docs/film/staging/) explains how people and objects are built. The [API documents](https://automovie.dev/api/modules/_automovie_human.html) list every export.
