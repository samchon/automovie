# @automovie/engine

Validates AutoMovie records and computes what each frame contains, without a renderer. Results depend only on the inputs and their seeds, in a browser or in Node.js.

`@automovie/motions` composes the engine's motion primitives into human actions, and `@automovie/render` draws the scenes it computes. The records are typed by `@automovie/interface`.

## Example

```ts
import { AutoMovieEngineValidation } from "@automovie/engine";
import type { IAutoMovieModel } from "@automovie/interface";

export function checkModel(model: IAutoMovieModel): void {
  const result = AutoMovieEngineModelValidation.validateModel({ model });
  if (result.success === false)
    for (const violation of result.violations)
      console.error(violation.path, violation.expected);
}
```

A failure lists every violation, each with the JSON path of the value and the condition it missed.

## Entry points

| Entry | Use |
| --- | --- |
| `AutoMovieEngineValidation` | Check a model or other record |
| `AutoMovieEngineStage.stageScene` | Place the cast, set, cameras and lights |
| `AutoMovieEngineShot.performShot` | Compile one beat into a shot |
| `AutoMovieEngineEditorial.cutSequence` | Cut built shots into a sequence |
| `AutoMovieEngineMotionSampling` | Sample a motion's pose or root at a second |
| `AutoMovieEngineKinematics.resolvePose` | Resolve a pose to bone transforms |
| `AutoMovieEngineVector3` | Vector math |
| `AutoMovieEngineQuaternion` | Rotation math |
| `AutoMovieEngineRandom` | Seeded random streams and noise |
| `AutoMovieEnginePhysicalSimulation.compute` | Compute a film's physics once |
| `AutoMovieEnginePhysicalPlayback` | Replay computed physics by time |

The [API reference](https://samchon.github.io/automovie/api/) lists every export.
