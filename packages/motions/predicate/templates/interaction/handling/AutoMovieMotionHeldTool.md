# src/templates/interaction/handling/AutoMovieMotionHeldTool.ts#AutoMovieMotionHeldTool.write

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`write` returns one act that draws the mark from point to point on the surface and lifts the tip.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Points, times, turns and the lift are the author's; the tip is kept on the surface as the act documents.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionHeldTool.test.ts:47-64` states `lifts` and open turns; `lifts: null` and held turns are not observed. Required: play them. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHeldTool.ts#AutoMovieMotionHeldTool.workHeld

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`workHeld` returns one act: the tool is placed, the member meets the joint, works it, keeps it and lets it come back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Values, pace and every duration are inputs.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionHeldTool.test.ts:66-83` states `position`; `position: null` and a stated stance are not observed. Required: play them. The suite was not run in this review.

- satisfied: false
