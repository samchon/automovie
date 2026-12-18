# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.selfAction

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared self-directed action from src/internal/human-expression/selfAction.ts#selfAction for the authored roll, stretch or fist-pump selection, count, hand and manner.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanExpression.selfAction delegates to prepareSelfAction, which composes the selected stroke, keyed joint or reach declarations through Motion compiler primitives and emits the authored phases; it computes no pose.
