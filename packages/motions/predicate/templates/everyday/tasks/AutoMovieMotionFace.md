# src/templates/everyday/tasks/AutoMovieMotionFace.ts#AutoMovieMotionFace.present

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`present` returns one act: the thing is shown, looked at, held, worked in turn and taken back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Places, aims, works, waits and durations are the author's.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionFace.test.ts` plays `present` with `presses`, `slides`, `drives`, `repeats`, `placed` and `laid` shows, and a `stance` with `bearings` through the SDK. `AutoMovieMotionFace.manner.test.ts` plays `present` under a manner with two seeds, two skill table values, outside-id preservation, and hold/return checks. With the stated `stance`, a play case reads that its bearing was compiled into a relation that keeps the body where it stands (`src/internal/test/staging/assertRootBearing.ts`).

- satisfied: true

# src/templates/everyday/tasks/AutoMovieMotionFace.ts#AutoMovieMotionFace.strikeMatch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`strikeMatch` returns one act: the head is struck, carried, burns, is shaken and the ends return.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Times, places and the shake are inputs; a `null` shake adds no time.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionFace.test.ts` plays `strikeMatch` with an authored shake, `shakes: null` (verifying zero added shake time), and a `stance` with `bearings` through the SDK. `AutoMovieMotionFace.manner.test.ts` plays `strikeMatch` under a manner with two seeds, two skill table values, outside-id preservation, and slide/lit/return checks. With the stated `stance`, a play case reads that its bearing was compiled into a relation that keeps the body where it stands (`src/internal/test/staging/assertRootBearing.ts`).

- satisfied: true
