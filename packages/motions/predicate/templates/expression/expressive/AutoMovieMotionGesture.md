# src/templates/expression/expressive/AutoMovieMotionGesture.ts#AutoMovieMotionGesture.gesture

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`gesture` returns one act of strokes in turn, each held or passing, and the return.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Places, shapes, shakes, times and aims are the author's; a `lasts` of 0 only states a passing stroke.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionGesture.test.ts` plays strokes with places, shapes, shakes, aims, returns, joint-only strokes, and a stated `stance` with bearings through the SDK. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true
