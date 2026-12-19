# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.sweep

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a two-handed broom's shared world course—one `custodyShare` path with both shaft grips and ready, far and recovered poses over stroke and recover phases—decisive at `swept`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/floor-cleaning/prepareHumanSweep.ts#prepareHumanSweep`, which forwards the two grip sites and family/event names to `prepareHumanCleaningStroke`; that helper builds literal custodyShare holders, path poses, phase lengths and repeat-grip cuts on the precompiled `CLEANING_STROKE` template. The Motion compiler solves the broom, hands and arms.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanUtensilTasks.sweep: Motion template. It composes a two-handed broom's shared world course—one `custodyShare` path with both shaft grips and ready, far and recovered poses over stroke and recover phases—decisive at `swept`. The feature case `utensil-sweep` in `packages/motions/src/executable/cases/feature/utensilFeatures.ts` stands a stock mop on its face 0.55 m ahead of an average performer, tipped back 35 degrees, has the performer take its `upperGrip` and `lowerGrip` with a mop pass that reaches over 0.6 seconds and ends in the ready pose, and then plays `sweep` with the same grips, sweeping over 0.7 seconds to a far pose 0.3 m further on, tipped back 25 degrees, and recovering over 0.5. It requires the sweep's `stroke`, `swept` and `recovered` in that order, the tool's `face` site to move along the floor from `stroke` to `swept` by at least the shared site tolerance and to be back within that tolerance at `recovered`, and both hands to grip the tool at `recovered`. The stock broom names one `shaft` site for both hands, which put them 208 mm past reach at the far pose, so the case sweeps with the mop.
