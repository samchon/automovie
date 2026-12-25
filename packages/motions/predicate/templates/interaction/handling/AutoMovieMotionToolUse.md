# src/templates/interaction/handling/AutoMovieMotionToolUse.ts#AutoMovieMotionToolUse.useTool

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`useTool` returns one act that comes to the work, repeats the stroke and goes back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The stroke, its period and count and the places are inputs.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionToolUse.test.ts:23-39` passes empty `touches`, `bearings` and `balanced` and a stated `returns`; `returns: null`, touches and the bearings are not observed. Required: play them. The suite was not run in this review.

- satisfied: false
