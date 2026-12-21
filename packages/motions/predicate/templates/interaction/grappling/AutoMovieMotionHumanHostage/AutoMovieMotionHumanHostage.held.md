# src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.held

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The follower reads the holder action as its step anchor and releases at loosed.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Calls escort(props, "hostage") to emit a "follow" meetingLink anchored to props.holder.action with props.follows between "held" and "loosed". Computes no passive follower stepping, posture compliance or contact-constraint integration.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHostage.held requests this outcome. AutoMovieMotionHumanGrappling.test.ts requests program admission for both disarm roles and counts transfers. Escort playback remains unverified.
