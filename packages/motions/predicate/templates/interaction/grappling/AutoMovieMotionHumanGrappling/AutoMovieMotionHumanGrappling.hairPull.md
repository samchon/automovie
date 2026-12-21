# src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.hairPull

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The hand follows the supplied pull stage between gripping the hair and releasing it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Calls grip("hairPull", props, [props.pull]) to embed the caller's single pull reach stage inside gripOn between "ready" and "relax". Computes no hair-strand tension, head-tilt displacement or pull-arc interpolation.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanGrappling.hairPull requests this outcome. AutoMovieMotionHumanGrappling.test.ts distinguishes a denied cue from a two-site hold. Grip trajectories still need playback verification.
