# src/templates/interaction/handling/AutoMovieMotionPropActs.ts#AutoMovieMotionPropActs.release

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`release` returns one act in which the grip holds until the release, may open and lets weight lead the thing.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The release time, the recovery and the grip are the author's, and no flight is computed here.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionPropActs.test.ts` plays `release` at `0` and `2` m/s with `opens: null`, and opening members (`opens`) through the SDK. `AutoMovieMotionPropActs.manner.test.ts` plays `release` under a manner with drawn seeds and skill table values while keeping the outside body unchanged and required free-fall motion met. Every case states `stance: UNSTATED`, so the effect of `stance` is unobserved.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionPropActs.ts#AutoMovieMotionPropActs.pushPull

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`pushPull` returns one act: the body meets the load, moves it or presses on it, releases and returns.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Handles, load way, steps and times are inputs and no force is computed for a moving load.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionPropActs.test.ts` plays `pushPull` for pressing and travelling loads, single and multiple `handles`, and `returns` after a travelling load through the SDK. `AutoMovieMotionPropActs.manner.test.ts` plays `pushPull` under a manner with drawn seeds and skill table values while keeping the outside body unchanged and required press contact and return met. Every `pushPull` case states `stance: UNSTATED`, so the effect of `stance` is unobserved.

- satisfied: false
