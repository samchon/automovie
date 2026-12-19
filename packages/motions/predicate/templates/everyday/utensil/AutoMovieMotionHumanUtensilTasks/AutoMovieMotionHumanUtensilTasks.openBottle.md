# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.openBottle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes one hand steadying a bottle while the other turns the separate screw cap through authored loosened and lifted poses, two phases and an `opened` event, decisive at `opened`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/container-opening/prepareHumanBottleOpening.ts#prepareHumanBottleOpening`, which forwards the bottle, cap and family to `prepareHumanHeldClosure`; the helper only constructs the vessel carry, closure move path and phase declarations bound to the precompiled `HELD_CLOSURE` template. The Motion compiler solves the hands, cap and bottle.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanUtensilTasks.openBottle` keeps its promise: Motion template. It composes one hand steadying a bottle while the other turns the separate screw cap through authored loosened and lifted poses, two phases and an `opened` event, decisive at `opened`. The namespace SDK cases in `packages/motions/src/executable/cases/feature/utensilFeatures.ts` (utensil-snip) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
