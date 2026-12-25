# src/templates/interaction/handling/AutoMovieMotionHeldTool.ts#AutoMovieMotionHeldTool.write

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`write` returns one act that draws the mark from point to point on the surface and lifts the tip.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Points, times, turns and the lift are the author's; the tip is kept on the surface as the act documents.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionHeldTool.test.ts` plays `write` with stated `lifts` and `lifts: null`, and with open and held turns through the SDK. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHeldTool.ts#AutoMovieMotionHeldTool.workHeld

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`workHeld` returns one act: the tool is placed, the member meets the joint, works it, keeps it and lets it come back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Values, pace and every duration are inputs.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionHeldTool.test.ts` plays `workHeld` with stated `position`, `position: null`, and stated `stance` through the SDK. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true
