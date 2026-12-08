# `@automovie/interface`

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/@automovie/interface.svg)](https://www.npmjs.com/package/@automovie/interface) [![NPM Downloads](https://img.shields.io/npm/dm/@automovie/interface.svg)](https://www.npmjs.com/package/@automovie/interface) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://samchon.github.io/automovie/docs/)

The TypeScript types of AutoMovie records: models, scripts, staging, shots, sequences and motion. It holds types only, so import it with `import type`.

A production made by `npx automovie create` already depends on this package. Install it yourself to type records your own program reads or writes.

## Example

Type a script with one beat.

```ts
import type { IAutoMovieScript } from "@automovie/interface";

export const script: IAutoMovieScript = {
  logline: "A courier crosses the square before the rain.",
  theme: "haste",
  cast: [{ node: "courier", character: "A young courier", modelRef: null }],
  beats: [
    {
      id: "cross",
      name: "the crossing",
      summary: "The courier runs across the square.",
      durationHint: 4,
    },
  ],
};
```

A type checks nothing at runtime. `@automovie/engine` validates these records.

## Learn more

Where to see and read more.

- [API Documents](https://samchon.github.io/automovie/api/modules/_automovie_interface.html)
