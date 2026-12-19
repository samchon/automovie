# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.scoop

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held spoon's move through authored ready, loaded and lifted poses in a course frame, optional transfer of a staged food portion onto its receiving site at `scooped`, decisive at `scooped`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/utensil-actions/prepareHumanScoop.ts#prepareHumanScoop`, which emits only the literal custodyMove pose path and optional custodyTransfer operand from the authored poses and food site, binding them to the precompiled `SCOOP` template. The Motion compiler solves the spoon, hand and portion motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanUtensilTasks.scoop: Motion template. It composes a held spoon's move through authored ready, loaded and lifted poses in a course frame, optional transfer of a staged food portion onto its receiving site at `scooped`, decisive at `scooped`. The concrete case `tool-scoop` in `packages/motions/src/executable/cases/toolUtensilCases.ts` exercises `AutoMovieMotionHumanUtensilTasks.scoop` through the public motion composition.
