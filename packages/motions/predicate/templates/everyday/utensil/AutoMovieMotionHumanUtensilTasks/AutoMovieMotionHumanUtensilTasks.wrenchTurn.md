# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.wrenchTurn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held wrench's move through authored via and turned poses in a fixed fastener-axis frame using a two-phase custodyMove path, decisive at `turned`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/workshop-actions/prepareHumanWrenchTurn.ts#prepareHumanWrenchTurn`, which only builds the literal custodyMove frame and pose path declarations from the authored keys and binds them to the precompiled `WRENCH_TURN` template. The Motion compiler solves the wrench, grip and hand path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanUtensilTasks.wrenchTurn: Motion template. It composes a held wrench's move through authored via and turned poses in a fixed fastener-axis frame using a two-phase custodyMove path, decisive at `turned`. The feature case `utensil-wrench-turn` in `packages/motions/src/executable/cases/feature/utensilFeatures.ts` has an average performer stand 0.3 seconds, pick up a 0.2 m upright bar from the bench beside the right hand by its `grip`, and play `wrenchTurn` in a frame on a bolt at (-0.15, 0.95, 0.4) m, turning it about the vertical through 20 degrees over 0.4 seconds and on to 40 over 0.35. It requires the bar's `base` site to meet the bolt at `turned` and the right hand to grip it there. The clock publishes no `via` instant, so the intermediate key is not read.
