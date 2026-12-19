# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.drill

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held drill's carry, index trigger drive and bit trace along authored ready/depth points in a work frame, with squeeze, feed, withdraw and release phases, decisive at `fed`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/workshop-actions/prepareHumanDrill.ts#prepareHumanDrill`, which only emits literal custody carry, hand-drive and reach-arm trace declarations from the authored trigger, bit, work frame and points, binding them to the precompiled `DRILL` template. The Motion compiler solves the trigger digit, bit path and drill pose.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanUtensilTasks.drill: Motion template. It composes a held drill's carry, index trigger drive and bit trace along authored ready/depth points in a work frame, with squeeze, feed, withdraw and release phases, decisive at `fed`. The concrete case `tool-drill` in `packages/motions/src/executable/cases/toolUtensilCases.ts` exercises `AutoMovieMotionHumanUtensilTasks.drill` through the public motion composition.
