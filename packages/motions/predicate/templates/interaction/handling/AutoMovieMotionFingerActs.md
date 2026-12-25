# src/templates/interaction/handling/AutoMovieMotionFingerActs.ts#AutoMovieMotionFingerActs.text

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`text` returns one act that brings the places, taps them and returns.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The function adds no value of its own; the taps and places are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionFingerActs.test.ts:48-67` plays one voice with `stance: UNSTATED`; several ends, a stated stance and empty `places` or `returns` are not observed. Required: play them. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionFingerActs.ts#AutoMovieMotionFingerActs.turnPage

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`turnPage` returns one act that takes the edge, turns the leaf to its angle and lets go, then returns the holder.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Grip, hinge, angle, times and pace are inputs and nothing is computed from them.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionFingerActs.test.ts:69-82` passes `stance: UNSTATED` and a stated `returns`; `returns: null`, a stated stance and another pace are not observed. Required: play them. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionFingerActs.ts#AutoMovieMotionFingerActs.countMoney

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`countMoney` returns one act in which each piece is put down after the one before has been let go and its holder is back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The function only chains the authored pieces.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionFingerActs.test.ts:84-105` checks each counted moment, the chaining of the second piece and the resting places against seconds derived from the authored times. The suite was not run in this review.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionFingerActs.ts#AutoMovieMotionFingerActs.regrasp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`regrasp` returns one act that changes the grip or slides the thing, with the members closing for as long as the new grip holds.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Grips, way, overlap and durations are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionFingerActs.test.ts:107-132` passes `closes: null`, `holds: null` and `stance: UNSTATED`; closing members, a finite hold and a stated stance are not observed. Required: play them. The suite was not run in this review.

- satisfied: false
