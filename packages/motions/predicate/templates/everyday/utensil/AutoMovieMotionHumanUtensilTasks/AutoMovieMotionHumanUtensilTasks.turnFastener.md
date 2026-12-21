# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.turnFastener

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held wrench driving a fastener through a `gripDriveTool` operand with the authored angle, clearance and timing, decisive at `turned`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The tool drive binds the wrench and fastener sites to one signed travel and clearance request.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Test suite `AutoMovieMotionHumanUtensilTasks.remaining.test.ts` exercises `turnFastener`. The fastener case binds a 30-degree turn to the wrench grip and nut hex. It requires a named turn and a compiler finding identifying the absent wrench or nut.
