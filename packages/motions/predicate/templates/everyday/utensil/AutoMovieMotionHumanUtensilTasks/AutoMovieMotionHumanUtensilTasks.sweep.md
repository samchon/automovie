# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.sweep

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a two-handed broom's shared world course—one `custodyShare` path with both shaft grips and ready, far and recovered poses over stroke and recover phases—decisive at `swept`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/floor-cleaning/prepareHumanSweep.ts#prepareHumanSweep`, which forwards the two grip sites and family/event names to `prepareHumanCleaningStroke`; that helper builds literal custodyShare holders, path poses, phase lengths and repeat-grip cuts on the precompiled `CLEANING_STROKE` template. The Motion compiler solves the broom, hands and arms.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanUtensilTasks.sweep` keeps its promise: Motion template. It composes a two-handed broom's shared world course—one `custodyShare` path with both shaft grips and ready, far and recovered poses over stroke and recover phases—decisive at `swept`. The namespace SDK cases in `packages/motions/src/executable/cases/feature/utensilFeatures.ts` (utensil-snip) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
