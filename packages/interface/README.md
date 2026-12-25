# `@automovie/interface`

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/@automovie/interface.svg)](https://www.npmjs.com/package/@automovie/interface) [![NPM Downloads](https://img.shields.io/npm/dm/@automovie/interface.svg)](https://www.npmjs.com/package/@automovie/interface) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://automovie.dev/docs/)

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

A type checks nothing at runtime. The compiler validates these records through the owning domain services.

## Upgrade

These changes ask for an edit in code that was written against an earlier version:

- The laws `ellipse-radius` and `ellipse-complement` of a model's draw are gone with `IAutoMovieModelEllipseRadius` and `IAutoMovieModelEllipseComplement`. State `{ type: "solve", measure, value, minimum, maximum }` at the open size, with the ellipse as the `outline` of `measure` and its perimeter as `value`. Any outline and any formula can be measured, not only an ellipse. A radius of a circle is its girth divided by 2π.
- A loose part of a rig no longer moves by itself unless `simulates` of its body names it or a statement holds, pushes or cuts its matter. A held part follows its links with a lag, a free one stands on its body, and loose joints keep their stated values. A simulated part begins in the shape of its asset. State `settles` where it shall come to rest first.
- A perimeter too short for the known semi-axis no longer leaves the size out. The nearest size is taken, and a finding names the length asked for and the one reached.

## Learn more

The [API documents](https://automovie.dev/api/modules/_automovie_interface.html) list every type.
