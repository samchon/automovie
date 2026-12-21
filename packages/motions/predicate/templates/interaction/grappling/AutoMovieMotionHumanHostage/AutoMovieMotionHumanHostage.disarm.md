# src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.disarm

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The defender holds both sites and receives control only on a taken outcome.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Calls exchange(props, "defender") to emit a "lead" meetingLink gripping props.wrist and props.forearm, adding handClose and custodyTransfer at "taken" when outcome is "taken", with policy.decisive set to outcome. Computes no wrist-leverage torque, weapon-strip trajectories or transfer IK.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHostage.disarm requests this outcome. AutoMovieMotionHumanGrappling.test.ts requests program admission for both disarm roles and counts transfers. Escort playback remains unverified.
