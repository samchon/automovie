# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.openJar

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes one hand steadying a jar with a custody carry while the other turns the separate lid through authored loosened and lifted poses, two phases and an `opened` event, decisive at `opened`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/container-opening/prepareHumanJarOpening.ts#prepareHumanJarOpening`, which delegates to `prepareHumanHeldClosure` to emit literal vessel carry, closure move path and phase declarations from the authored course and binds them to the precompiled `HELD_CLOSURE` template. The Motion compiler solves both hands, the lid and the jar.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanUtensilTasks.openJar` keeps its promise: Motion template. It composes one hand steadying a jar with a custody carry while the other turns the separate lid through authored loosened and lifted poses, two phases and an `opened` event, decisive at `opened`. The namespace SDK cases in `packages/motions/src/executable/cases/feature/utensilFeatures.ts` (utensil-snip) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
