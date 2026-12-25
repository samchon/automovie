# src/templates/interaction/handling/AutoMovieMotionPropActs.ts#AutoMovieMotionPropActs.release

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`release` returns one act in which the grip holds until the release, may open and lets weight lead the thing.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The release time, the recovery and the grip are the author's, and no flight is computed here.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionPropActs.test.ts` plays `release` at `0` and `2` m/s with `opens: null`, opening members (`opens`), and stated `stance` through the SDK. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionPropActs.ts#AutoMovieMotionPropActs.pushPull

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`pushPull` returns one act: the body meets the load, moves it or presses on it, releases and returns.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Handles, load way, steps and times are inputs and no force is computed for a moving load.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionPropActs.test.ts` plays `pushPull` for pressing and travelling loads with stated `stance`, single and multiple `handles`, and `returns` after a travelling load through the SDK. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true
