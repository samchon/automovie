# src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.grapple

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The cast shares an accent. Denial leaves the entered stance without a contact or load.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Maps props.blocking ("turn" to trunkTurn, "dip" to trunkCrouch, "denied" to no body or contact operand) and optional props.contact (palm reachArm) into a three-phase contactSequence (approach, accent, release, end "settled"). Computes no collision impulse, weight shift or arm-reach IK.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanGrappling.grapple requests this outcome. AutoMovieMotionHumanGrappling.test.ts distinguishes a denied cue from a two-site hold. Grip trajectories still need playback verification.
