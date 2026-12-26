# `@automovie/film`

Film determines what the audience sees and hears across an edit. [Kinematics](https://github.com/samchon/automovie/blob/master/packages/kinematics/README.md) supplies the staged action. Film places cameras, evaluates visibility and lighting, schedules sound and lip-sync, and prepares frames for [render](https://github.com/samchon/automovie/blob/master/packages/render/README.md).

## Read an edit

Use `compiler.film` from [the SDK](https://github.com/samchon/automovie/blob/master/packages/compiler/README.md) to work with a sequence. `schedule` resolves the order and timing of the shots. `prepare` checks required events and continuity and returns a playback reader. Read it in production seconds from zero up to, but excluding, its duration.

A shot can occur more than once. Each occurrence has its own trim, playback rate and transition. Use the reader's `cuts` to compare the views at hard cuts between two plays of the same scene.

## Describe a deliberate cut

The following rules on the incoming [sequence shot](https://github.com/samchon/automovie/blob/master/packages/interface/src/cinematics/IAutoMovieSequenceShot.ts) specify that the camera crosses the line between the rider and cart and that the rider's image height at least doubles.

```ts
import type { IAutoMovieSequenceShot } from "@automovie/interface";

export const cut: IAutoMovieSequenceShot["cut"] = [
  { type: "side", between: ["rider", "cart"], changes: true },
  { type: "size", of: "rider", minimum: 1 },
];
```

Both shots must identify the subjects by the same IDs for comparison. A change in side or screen order without a rule produces a warning. A failed or unmeasurable rule produces a finding. The edit still plays.

The [public exports](src/index.ts) include `AutoMovieFilmFrameClock` for rational frame boundaries, `AutoMovieFilmLighting` and `AutoMovieFilmLipSync`. The compiler's film service also checks recorded takes and plans delivery.
