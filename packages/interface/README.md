# @automovie/interface

TypeScript types for AutoMovie records: models, scripts, staging, shots, sequences and motion. The package holds types only, so import it with `import type`.

A type checks nothing at runtime. `@automovie/engine` validates and computes these records.

## Example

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

`AutoMovieEngineStage.stageScene` takes this script and an `IAutoMovieStage` that places its cast.

## Main types

| Type | Describes |
| --- | --- |
| `IAutoMovieModel` | A character with a skeleton, or a prop without one |
| `IAutoMovieScript` | The cast and the ordered beats |
| `IAutoMovieStage` | Actors, set pieces, cameras and lights before a shot |
| `IAutoMovieShot` | One continuous take over shot-local seconds |
| `IAutoMovieEditPlan` | The cut list over built shots |
| `IAutoMovieSequence` | The edited timeline of shots |
| `IAutoMovieValidation` | A check's success, or every violation it found |

The [API reference](https://samchon.github.io/automovie/api/) lists every type.
