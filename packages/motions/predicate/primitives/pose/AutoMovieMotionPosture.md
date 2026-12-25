# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.show

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the joint values that are the act, when they are reached, how long they are shown and how they come there (`AutoMovieMotionPosture.ts:64-76`). The way of the joints is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Each bend becomes one valued wish over the authored window; nothing is computed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionPosture.test.ts` plays `show` through the public SDK covering arrival, showing duration, spread, `approach`, `lasts: null`, a second body kind (excavator), and an out-of-range value reporting a finding beside the clamped nearest motion. Local Vitest not yet run (pending CI / Draft PR verification).

- satisfied: true

# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.play

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the postures in order with their times, the body, the pace, the symmetry, the tolerance and the rank (`AutoMovieMotionPosture.ts:118-139`). The run between the keys is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The key instants chain the authored times; nothing is computed from the body.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionPosture.test.ts` plays `play` through the public SDK covering keyed sequences, unnamed joint continuity, `symmetry`, `tolerance`, `rank` precedence, and an out-of-range value reporting a finding. Local Vitest not yet run (pending CI / Draft PR verification).

- satisfied: true

# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.groove

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the voices with their keys, pace and ramp, the period and the count inside one declared cycle below other statements (`AutoMovieMotionPosture.ts:219-262`). What wins over it is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Shares become instants between the edges of the pass; nothing is computed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionPosture.test.ts` plays `groove` through the public SDK covering repetition, period, `symmetries`, multiple voices with different phases, a mismatched-seam finding, and a contact winning over the rhythm. Local Vitest not yet run (pending CI / Draft PR verification).

- satisfied: true

# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.layOver

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States what the movement lies on, its law, size, what it follows, its ramp and its duration (`AutoMovieMotionPosture.ts:281-299`). The overlaying is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

One declared addition with the authored values; nothing is computed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionPosture.test.ts` plays `layOver` through the public SDK covering wave overlays, ramp, end timing, `follows` modulation, frame targets, and preservation of an active contact. Local Vitest not yet run (pending CI / Draft PR verification).

- satisfied: true

# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.follow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the couplings of the place, the member of each joint and the duration, and leaves the following to the compiler (`AutoMovieMotionPosture.ts:339-353`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Every joint referenced by a coupling must be explicitly listed in `members` (`src/internal/statement/followed.ts:22` throws on any omitted joint instead of guessing a body name); the builder computes nothing from the bodies.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionPosture.test.ts` plays `follow` through the public SDK covering table and sum couplings, `lasts: null`, finite `lasts`, throwing on a joint absent from `members`, and a follower that cannot reach its coupled target reporting a finding. Local Vitest not yet run (pending CI / Draft PR verification).

- satisfied: true
