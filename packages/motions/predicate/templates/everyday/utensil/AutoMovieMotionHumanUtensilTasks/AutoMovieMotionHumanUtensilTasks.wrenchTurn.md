# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.wrenchTurn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held wrench's move through authored via and turned poses in a fixed fastener-axis frame using a two-phase custodyMove path, decisive at `turned`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/workshop-actions/prepareHumanWrenchTurn.ts#prepareHumanWrenchTurn`, which only builds the literal custodyMove frame and pose path declarations from the authored keys and binds them to the precompiled `WRENCH_TURN` template. The Motion compiler solves the wrench, grip and hand path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanUtensilTasks.wrenchTurn: Motion template. It composes a held wrench's move through authored via and turned poses in a fixed fastener-axis frame using a two-phase custodyMove path, decisive at `turned`. The concrete case `tool-wrench` in `packages/motions/src/executable/cases/toolUtensilCases.ts` exercises `AutoMovieMotionHumanUtensilTasks.wrenchTurn` through the public motion composition.
