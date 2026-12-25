# src/templates/everyday/tasks/AutoMovieMotionFace.ts#AutoMovieMotionFace.present

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`present` returns one act: the thing is shown, looked at, held, worked in turn and taken back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Places, aims, works, waits and durations are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionFace.test.ts:34-83` plays `presses` and `slides` with `stance: UNSTATED`; works of type `drives` and `repeats` and a stated stance are not observed. Required: play them. The suite was not run in this review.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionFace.ts#AutoMovieMotionFace.strikeMatch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`strikeMatch` returns one act: the head is struck, carried, burns, is shaken and the ends return.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Times, places and the shake are inputs; a `null` shake adds no time.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionFace.test.ts:85-107` passes a shake and `stance: UNSTATED`; `shakes: null` and a stated stance are not observed. Required: play them. The suite was not run in this review.

- satisfied: false
