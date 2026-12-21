# src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.yieldWeapon

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The armed role retains custody through a denial or until the agreed transfer.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Calls exchange(props, "armed") to emit a single custodyCarry operand on props.armedHand ending at "taken" or "end" and mapping armed cue "taken" to "released" when taken. Computes no weapon drop trajectory, finger release timing or arm recoil.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHostage.yieldWeapon requests this outcome. AutoMovieMotionHumanGrappling.test.ts requests program admission for both disarm roles and counts transfers. Escort playback remains unverified.
