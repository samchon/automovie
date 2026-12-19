# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.cutWithKnifeAndFork

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a stationary fork carried by one hand with a knife carried by the other while its blade traces the authored polyline course from `cutStart` to `cutEnd`, decisive at `cutEnd`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/utensil-actions/prepareHumanCutWithKnifeAndFork.ts#prepareHumanCutWithKnifeAndFork`, which only emits literal fork/knife custody carries and the traceAlong path operand from the authored course, path and sides, bound to the precompiled `CUT_WITH_KNIFE_AND_FORK` template. The Motion compiler solves the knife path, fork hold and timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanUtensilTasks.cutWithKnifeAndFork: Motion template. It composes a stationary fork carried by one hand with a knife carried by the other while its blade traces the authored polyline course from `cutStart` to `cutEnd`, decisive at `cutEnd`. The concrete case `tool-cutlery` in `packages/motions/src/executable/cases/toolUtensilCases.ts` exercises `AutoMovieMotionHumanUtensilTasks.cutWithKnifeAndFork` through the public motion composition.
