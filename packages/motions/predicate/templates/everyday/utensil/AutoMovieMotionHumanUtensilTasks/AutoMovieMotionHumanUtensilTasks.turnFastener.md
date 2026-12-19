# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.turnFastener

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held wrench driving a fastener through a `gripDriveTool` operand with the authored angle, clearance and timing, decisive at `turned`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/workshop-actions/prepareHumanFastenerTurn.ts#prepareHumanFastenerTurn`, which only emits the literal `gripDriveTool` target, tool site, side, angle, clearance and instants bound to the precompiled `FASTENER_TURN` template. The Motion compiler solves the wrench, fastener and hand motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanUtensilTasks.turnFastener: Motion template. It composes a held wrench driving a fastener through a `gripDriveTool` operand with the authored angle, clearance and timing, decisive at `turned`. The public SDK test `packages/motions/src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.remaining.test.ts` ("utensil turnFastener refuses an unstaged wrench and fastener") calls `AutoMovieMotionHumanUtensilTasks.turnFastener` with the right hand, the fastener's `hex` and the wrench's `grip` named as sites of props `nut` and `wrench`, its params cast past the type, in the `humanTemplateFixture` context, which stages an average performer and a partner standing 0.52 m ahead but no prop, and asserts that the result is refused with a finding whose path is not empty. It does not check which parameter the refusal names. No case turns a staged fastener, so the mating and turn are unmeasured.
