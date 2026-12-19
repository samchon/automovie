# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.selfAction

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared self-directed action from src/internal/human-expression/selfAction.ts#selfAction for the authored roll, stretch or fist-pump selection, count, hand and manner.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanExpression.selfAction delegates to prepareSelfAction, which composes the selected stroke, keyed joint or reach declarations through Motion compiler primitives and emits the authored phases; it computes no pose.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanExpression.selfAction declares: Returns the prepared self-directed action from src/internal/human-expression/selfAction.ts#selfAction for the authored roll, stretch or fist-pump selection, count, hand and manner. The public SDK test packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanExpression.test.ts ("everyday expression plan", "Check everyday expression cues, self-contact and self-action roll plans") exercises this behavior through the public SDK and checks the compiled result.
