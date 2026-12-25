# src/templates/expression/expressive/AutoMovieMotionGesture.ts#AutoMovieMotionGesture.gesture

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`gesture` returns one act of strokes in turn, each held or passing, and the return.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Places, shapes, shakes, times and aims are the author's; a `lasts` of 0 only states a passing stroke.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionGesture.test.ts:19-74` passes `stance: UNSTATED` in every take; a stated stance with its bearings is not observed. Required: play one. The suite was not run in this review.

- satisfied: false
