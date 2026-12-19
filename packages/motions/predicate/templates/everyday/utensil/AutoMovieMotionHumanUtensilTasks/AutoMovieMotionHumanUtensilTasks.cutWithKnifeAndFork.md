# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.cutWithKnifeAndFork

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a stationary fork carried by one hand with a knife carried by the other while its blade traces the authored polyline course from `cutStart` to `cutEnd`, decisive at `cutEnd`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/utensil-actions/prepareHumanCutWithKnifeAndFork.ts#prepareHumanCutWithKnifeAndFork`, which only emits literal fork/knife custody carries and the traceAlong path operand from the authored course, path and sides, bound to the precompiled `CUT_WITH_KNIFE_AND_FORK` template. The Motion compiler solves the knife path, fork hold and timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanUtensilTasks.cutWithKnifeAndFork` keeps its promise: Motion template. It composes a stationary fork carried by one hand with a knife carried by the other while its blade traces the authored polyline course from `cutStart` to `cutEnd`, decisive at `cutEnd`. The namespace SDK cases in `packages/motions/src/executable/cases/feature/utensilFeatures.ts` (utensil-snip) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
