# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.show

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the joint values that are the act, when they are reached, how long they are shown and how they come there (`AutoMovieMotionPosture.ts:64-76`). The way of the joints is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Each bend becomes one valued wish over the authored window; nothing is computed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionPosture.test.ts:18-29` covers arrival, the showing time and a spread on one arm. Unproven: `approach`, `lasts: null`, a second body kind in the unit test and the finding for a value that cannot be reached. Add those cases. The suite was not run in this review.

- satisfied: false

# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.play

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the postures in order with their times, the body, the pace, the symmetry, the tolerance and the rank (`AutoMovieMotionPosture.ts:118-139`). The run between the keys is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The key instants chain the authored times; nothing is computed from the body.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionPosture.test.ts:31-49` and many staged cases run the keys and join an unnamed joint. Unproven: `symmetry`, `tolerance` and `rank`, which no call states, and the finding for a value out of range. Add cases that observe each. The suite was not run in this review.

- satisfied: false

# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.groove

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the voices with their keys, pace and ramp, the period and the count inside one declared cycle below other statements (`AutoMovieMotionPosture.ts:219-262`). What wins over it is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Shares become instants between the edges of the pass; nothing is computed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionPosture.test.ts:51-67` and staged cases cover repetition, the period and `ramp`. Unproven: `symmetries`, several voices with different phases, the fade and its finding where the last value differs from the first, and a contact that wins over the rhythm. Add those cases. The suite was not run in this review.

- satisfied: false

# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.layOver

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States what the movement lies on, its law, size, what it follows, its ramp and its duration (`AutoMovieMotionPosture.ts:281-299`). The overlaying is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

One declared addition with the authored values; nothing is computed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionPosture.test.ts:69-81` and staged cases cover a wave, the ramp, the end and `size`. Unproven: `follows`, which no call states, an `on` other than a coordinate in the unit test and the statement that it breaks no contact and no wish. Add cases that observe each. The suite was not run in this review.

- satisfied: false

# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.follow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the couplings of the place, the member of each joint and the duration, and leaves the following to the compiler (`AutoMovieMotionPosture.ts:339-353`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

A joint that `members` does not list is silently given a body named by joining its thing path with `/` (`src/internal/statement/followed.ts:22`). This is a local fallback that guesses a body the author never stated. Require every joint of a coupling in `members`, or return the omission as a finding, instead of inventing a member.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionPosture.test.ts:83-113` covers a table and a sum, all joints listed, with `lasts: null`. Unproven: a finite `lasts`, a joint absent from `members`, a follower that cannot follow and its finding. Add those cases. The suite was not run in this review.

- satisfied: false
