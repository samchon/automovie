# src/templates/interaction/handling/AutoMovieMotionPropActs.ts#AutoMovieMotionPropActs.release

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`release` returns one act in which the grip holds until the release, may open and lets weight lead the thing.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The release time, the recovery and the grip are the author's, and no flight is computed here.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionPropActs.test.ts:105-125` passes `opens: null` and `stance: UNSTATED`; opening members and a stated stance are not observed. Required: play them. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionPropActs.ts#AutoMovieMotionPropActs.pushPull

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`pushPull` returns one act: the body meets the load, moves it or presses on it, releases and returns.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Handles, load way, steps and times are inputs and no force is computed for a moving load.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionPropActs.test.ts:127-168` passes `stance: UNSTATED` and one handle; a stated stance, several handles and returns after a travelling load are not observed. Required: play them. The suite was not run in this review.

- satisfied: false
