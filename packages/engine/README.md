# `@automovie/engine`

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/@automovie/engine.svg)](https://www.npmjs.com/package/@automovie/engine) [![NPM Downloads](https://img.shields.io/npm/dm/@automovie/engine.svg)](https://www.npmjs.com/package/@automovie/engine) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://samchon.github.io/automovie/docs/)

Validates AutoMovie records and computes what each frame contains, without drawing it. The same inputs and seeds give the same results, in a browser or in Node.js.

A production made by `npx automovie create` already depends on this package. Install it yourself to validate AutoMovie records or compute frames in your own program.

## Example

Check a model and print each violation.

```ts
import { AutoMovieEngineModelValidation } from "@automovie/engine";
import type { IAutoMovieModel } from "@automovie/interface";

export function checkModel(model: IAutoMovieModel): void {
  const result = AutoMovieEngineModelValidation.validateModel({ model });
  if (result.success === false)
    for (const violation of result.violations)
      console.error(violation.path, violation.expected);
}
```

A failure lists every violation, each with the JSON path of the value and the condition it missed.

## Learn more

Where to see and read more.

- [API Documents](https://samchon.github.io/automovie/api/modules/_automovie_engine.html)
