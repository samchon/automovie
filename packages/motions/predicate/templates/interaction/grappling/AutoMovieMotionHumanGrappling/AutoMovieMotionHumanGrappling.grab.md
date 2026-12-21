# src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.grab

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The selected hand grips the moving site until relax and returns.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Calls grip("grab", props, []) to emit a single gripOn operand for props.side on props.target across "start", "ready", "relax" and "end". Computes no finger-closing kinematics, approach path planning or garment deformation.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanGrappling.grab requests this outcome. AutoMovieMotionHumanGrappling.test.ts distinguishes a denied cue from a two-site hold. Grip trajectories still need playback verification.
