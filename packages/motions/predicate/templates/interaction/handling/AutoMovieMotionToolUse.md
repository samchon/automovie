# src/templates/interaction/handling/AutoMovieMotionToolUse.ts#AutoMovieMotionToolUse.useTool

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`useTool` returns one act that comes to the work, repeats the stroke and goes back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The stroke, its period and count and the places are inputs.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionToolUse.test.ts` plays `useTool` with `returns` and `returns: null`, empty and non-empty `touches`, and stated `bearings` through the SDK. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true
