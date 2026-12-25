# src/templates/interaction/grappling/AutoMovieMotionGrappling.ts#AutoMovieMotionGrappling.hold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`hold` returns one act: the holds arrive, close, last, let go and the ends come back, with `lasts: null` keeping them to the end of the staging.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Holds, times, stance and returns are inputs; the function adds no number and no policy of its own.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionGrappling.test.ts:52-156` observes the sequence, `lasts` by seconds and by instant, a stance left `UNSTATED` and returns, but never `lasts: null`, a non-null `closes`, a `stance` with `bearings` or `lead` other than 0. Required: play those options and check their effect. The suite was not run in this review.

- satisfied: false
