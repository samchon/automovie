# src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.headlock

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The forearm and opposite palm follow the neck and back of the head respectively.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Calls clinch with two "bear" holds pairing the chosen side forearm against props.neck and the opposite palm against props.backOfHead, relabeling the returned play "headlock". Computes no neck-wrap geometry, partner head-offset solving or forearm IK.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanGrappling.headlock requests this outcome. AutoMovieMotionHumanGrappling.test.ts distinguishes a denied cue from a two-site hold. Grip trajectories still need playback verification.
