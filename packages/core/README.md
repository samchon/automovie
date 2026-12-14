# `@automovie/core`

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/@automovie/core.svg)](https://www.npmjs.com/package/@automovie/core) [![NPM Downloads](https://img.shields.io/npm/dm/@automovie/core.svg)](https://www.npmjs.com/package/@automovie/core) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://automovie.dev/docs/)

Validates AutoMovie records and computes what each frame contains, without drawing it. The same inputs and seeds give the same results, in a browser or in Node.js.

A production made by `npx automovie create` already depends on this package. Install it yourself to validate AutoMovie records or compute frames in your own program.

## Example

Check a model and print each violation.

```ts
import { AutoMovieCoreModelValidation } from "@automovie/core";
import type { IAutoMovieModel } from "@automovie/interface";

export function checkModel(model: IAutoMovieModel): void {
  const result = AutoMovieCoreModelValidation.validateModel({ model });
  if (result.success === false)
    for (const violation of result.violations)
      console.error(violation.path, violation.expected);
}
```

A failure lists every violation, each with the JSON path of the value and the condition it missed.

## Learn more

The [API documents](https://automovie.dev/api/modules/_automovie_core.html) list every export.
