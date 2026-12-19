# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.turnFastener

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held wrench driving a fastener through a `gripDriveTool` operand with the authored angle, clearance and timing, decisive at `turned`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/workshop-actions/prepareHumanFastenerTurn.ts#prepareHumanFastenerTurn`, which only emits the literal `gripDriveTool` target, tool site, side, angle, clearance and instants bound to the precompiled `FASTENER_TURN` template. The Motion compiler solves the wrench, fastener and hand motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanUtensilTasks.turnFastener: Motion template. It composes a held wrench driving a fastener through a `gripDriveTool` operand with the authored angle, clearance and timing, decisive at `turned`. The public SDK test `packages/motions/src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.remaining.test.ts` ("utensil turnFastenerPlaying names the turn fastener play and keeps its parameters") exercises `AutoMovieMotionHumanUtensilTasks.turnFastener` directly and asserts that utensil turnFastenerPlaying names the turn fastener play and keeps its parameters.
