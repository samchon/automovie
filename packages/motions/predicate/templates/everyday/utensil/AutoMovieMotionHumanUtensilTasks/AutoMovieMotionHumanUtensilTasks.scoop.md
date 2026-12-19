# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.scoop

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held spoon's move through authored ready, loaded and lifted poses in a course frame, optional transfer of a staged food portion onto its receiving site at `scooped`, decisive at `scooped`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/utensil-actions/prepareHumanScoop.ts#prepareHumanScoop`, which emits only the literal custodyMove pose path and optional custodyTransfer operand from the authored poses and food site, binding them to the precompiled `SCOOP` template. The Motion compiler solves the spoon, hand and portion motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanUtensilTasks.scoop: Motion template. It composes a held spoon's move through authored ready, loaded and lifted poses in a course frame, optional transfer of a staged food portion onto its receiving site at `scooped`, decisive at `scooped`. The feature case `utensil-scoop` in `packages/motions/src/executable/cases/feature/utensilFeatures.ts` has an average performer stand 0.3 seconds, close the right hand on a stock spoon's `grip` without lifting it from the bench beside that hand, and play `scoop` in a frame at the spoon's bench point: entering at that point, loaded 0.03 m on and tilted 12 degrees, then lifted 0.08 m, over 0.5 and 0.4 seconds. It requires `scooped` to come no later than `lifted`, the spoon's `face` site to rise from `scooped` to `lifted` by at least the shared site tolerance, and the right hand to grip the spoon at `lifted`.
