# src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.disarm

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The defender holds both sites and receives control only on a taken outcome.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Calls exchange(props, "defender") to emit a "lead" meetingLink gripping props.wrist and props.forearm, adding handClose and custodyTransfer at "taken" when outcome is "taken", with policy.decisive set to outcome. Computes no wrist-leverage torque, weapon-strip trajectories or transfer IK.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK test `packages/motions/src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.test.ts` ("only the accepted disarm publishes one transfer at the end of the wrist hold") verifies `compiler.motion.program(...)` admission and custody transfer declaration for both `taken` and `denied` outcomes, and passes on HEAD. Full multi-performer playback remains pending.
