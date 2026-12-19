# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.drill

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held drill's carry, index trigger drive and bit trace along authored ready/depth points in a work frame, with squeeze, feed, withdraw and release phases, decisive at `fed`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/workshop-actions/prepareHumanDrill.ts#prepareHumanDrill`, which only emits literal custody carry, hand-drive and reach-arm trace declarations from the authored trigger, bit, work frame and points, binding them to the precompiled `DRILL` template. The Motion compiler solves the trigger digit, bit path and drill pose.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanUtensilTasks.drill` keeps its promise: Motion template. It composes a held drill's carry, index trigger drive and bit trace along authored ready/depth points in a work frame, with squeeze, feed, withdraw and release phases, decisive at `fed`. The namespace SDK cases in `packages/motions/src/executable/cases/feature/utensilFeatures.ts` (utensil-snip) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
