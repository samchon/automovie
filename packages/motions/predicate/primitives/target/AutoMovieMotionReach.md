# src/primitives/target/AutoMovieMotionReach.ts#AutoMovieMotionReach.bring

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States one goal of an end on a target frame, with the arrival, the stay, the bearing of the body, the approach, the moving coordinates and the rank as author inputs (`AutoMovieMotionReach.ts:91-104`, `408-428`). Unstated turns stay open and the choice of moving joints is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The builder maps `stays: undefined` to 0 as the documented meaning "only comes there" (`AutoMovieMotionReach.ts:93`) and assembles moments. It solves, searches and measures nothing.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionReach.test.ts:29-119` and `AutoMovieMotionReach.bodies.test.ts:190-341` cover arrival, stay, following, cancellation, several bodies and a missed root wish through the public SDK. Unproven: the effect of `by`, `rank` and `approach`; no call of `bring` in any test or staged case states one of them. Add cases that observe each. The suite was not run in this review.

- satisfied: false

# src/primitives/target/AutoMovieMotionReach.ts#AutoMovieMotionReach.through

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the targets in order, each with its arrival and pose, and leaves the way, the overlaps and the joint turns to the compiler (`AutoMovieMotionReach.ts:138-163`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The builder only chooses which statement carries the stated begin, from whether a place names a root or named pose (`AutoMovieMotionReach.ts:141-159`). No value is computed from the body or the way.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionReach.test.ts:122-135` and staged cases play several targets. Unproven: the effect of a place's `approach`, `hold`, `by` and `rank`, the pose of a place, and the finding for a target that cannot be met. Add cases that observe each. The suite was not run in this review.

- satisfied: false

# src/primitives/target/AutoMovieMotionReach.ts#AutoMovieMotionReach.repeat

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States places and touches by shares of a pass, with the period and the count as author inputs, inside one declared cycle (`AutoMovieMotionReach.ts:250-282`). The ways between the places are left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Shares become cycle instants and `later: -1` names the start of the act in the first pass (`AutoMovieMotionReach.ts:254-260`). Nothing is solved or retimed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionReach.test.ts:139-155` and staged cases cover places, touches and the passes. Unproven: the effect of `approach`, `hold`, `by` and `rank` of a place and the finding for a place or touch that cannot be met. Add cases that observe each. The suite was not run in this review.

- satisfied: false

# src/primitives/target/AutoMovieMotionReach.ts#AutoMovieMotionReach.look

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the pointing frame and axis, the target, the allowed miss, the times, the approach, the moving coordinates and the rank (`AutoMovieMotionReach.ts:326-359`). The turning of the body is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The angle limit is the declared `within` on a measure goal (`AutoMovieMotionReach.ts:343-353`). The builder computes no direction.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionReach.test.ts:158-177` and staged cases cover pointing, `within`, `lasts` and a missed target (`reachCases.ts:97`). Unproven: the effect of `rank` and `approach`, which no call states, and of `by`, which `hazardCases.ts:59` states without asserting what it limits. Add assertions for each. The suite was not run in this review.

- satisfied: false

# src/primitives/target/AutoMovieMotionReach.ts#AutoMovieMotionReach.apart

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States two body sets, the margin, which side yields and how long, and leaves the ways around to the compiler (`AutoMovieMotionReach.ts:388-406`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

One `meeting` of law `clear` with the authored values; no distance is computed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionReach.test.ts:179-200`, `carCases.ts:138` and `companyWayCases.ts:89` cover yielding and both durations. Unproven: `yields: "b"` and the finding for a margin that cannot be kept. Add those cases. The suite was not run in this review.

- satisfied: false
