# src/templates/interaction/handling/AutoMovieMotionFingerActs.ts#AutoMovieMotionFingerActs.text

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`text` returns one act that brings the places, taps them and returns.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The function adds no value of its own; the taps and places are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionFingerActs.test.ts` plays `text` with single and multiple voices, stated `stance`, and populated as well as empty `places` and `returns` through the SDK. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionFingerActs.ts#AutoMovieMotionFingerActs.turnPage

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`turnPage` returns one act that takes the edge, turns the leaf to its angle and lets go, then returns the holder.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Grip, hinge, angle, times and pace are inputs and nothing is computed from them.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionFingerActs.test.ts` plays `turnPage` with stated `returns` and `returns: null`, `stance: UNSTATED` and stated stance, and both `eased` and `even` paces through the SDK. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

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

`AutoMovieMotionFingerActs.test.ts` plays `regrasp` for slides and grip changes with `closes: null` and closing members, `holds: null` and finite `holds`, and stated `stance` through the SDK. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true
