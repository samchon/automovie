# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.show

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the joint values that are the act, when they are reached, how long they are shown and how they come there (`AutoMovieMotionPosture.ts:64-76`). The way of the joints is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Each bend becomes one valued wish over the authored window; nothing is computed. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionPosture.test.ts` and `AutoMovieMotionPosture.playing.test.ts` play `show` through the public SDK covering arrival, showing duration, spread, `approach`, `lasts: null`, a second body kind (excavator), an out-of-range value reporting a finding beside the clamped nearest motion, and a manner verifying seed repeat, distinct seeds, required events and outside-`of` preservation.

- satisfied: true

# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.play

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the postures in order with their times, the body, the pace, the symmetry, the tolerance and the rank (`AutoMovieMotionPosture.ts:118-139`). The run between the keys is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The key instants chain the authored times; nothing is computed from the body. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionPosture.test.ts` and `AutoMovieMotionPosture.playing.test.ts` play `play` through the public SDK covering keyed sequences, unnamed joint continuity, `symmetry`, `tolerance`, `rank` precedence, an out-of-range value reporting a finding, and a manner verifying seed repeat, distinct seeds, required events and outside-`of` preservation.

- satisfied: true

# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.groove

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the voices with their keys, pace and ramp, the period and the count inside one declared cycle below other statements (`AutoMovieMotionPosture.ts:219-262`). What wins over it is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Shares become instants between the edges of the pass; nothing is computed. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionPosture.test.ts` and `AutoMovieMotionPosture.playing.test.ts` play `groove` through the public SDK covering repetition, period, `symmetries`, multiple voices with different phases, a mismatched-seam finding, a contact winning over the rhythm, and a manner verifying seed repeat, distinct seeds, required events and outside-`of` preservation.

- satisfied: true

# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.layOver

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States what the movement lies on, its law, size, what it follows, its ramp and its duration (`AutoMovieMotionPosture.ts:281-299`). The overlaying is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

One declared addition with the authored values; nothing is computed. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionPosture.test.ts` and `AutoMovieMotionPosture.playing.test.ts` play `layOver` through the public SDK covering wave overlays, ramp, end timing, `follows` modulation, frame targets, preservation of an active contact, out-of-range clamping with `report: ["removed"]`, and a manner verifying seed repeat, distinct seeds, required events and outside-`of` preservation.

- satisfied: true

# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.follow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the couplings of the place, the member of each joint and the duration, and leaves the following to the compiler (`AutoMovieMotionPosture.ts:339-353`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The builder passes `couplings` and `members` into the group's `bindings` (`AutoMovieMotionPosture.ts:335-345`); the compiler resolves them and reports a joint missing from `members`. Nothing is computed from the bodies. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionPosture.bindings.test.ts` checks bound table couplings, findings for joints missing from `members`, playback of a coupled follower and an impossible range finding. `AutoMovieMotionPosture.playing.test.ts` verifies under a manner that one seed repeats, another seed differs, required events hold and statements outside `of` stay unchanged.

- satisfied: true
