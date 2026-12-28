# src/templates/expression/expressive/AutoMovieMotionGesture.ts#AutoMovieMotionGesture.gesture

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`gesture` returns one act of strokes in turn, each held or passing, and the return.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Places, shapes, shakes, times and aims are the author's; a `lasts` of 0 only states a passing stroke.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionGesture.test.ts` plays strokes with places, shapes, shakes, aims, returns, joint-only strokes, and a stated `stance` with bearings through the SDK. `AutoMovieMotionExpressive.manner.test.ts` plays `gesture` under a manner with two seeds, two skill table values, outside-id preservation, and target/return checks. With the stated `stance`, a play case reads that its bearing was compiled into a relation that keeps the body where it stands (`src/internal/test/staging/assertRootBearing.ts`).

- satisfied: true
