# src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.held

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The follower reads the holder action as its step anchor and releases at loosed.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Calls escort(props, "hostage") to emit a "follow" meetingLink anchored to props.holder.action with props.follows between "held" and "loosed". Computes no passive follower stepping, posture compliance or contact-constraint integration.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No live public SDK playback test yet covers `AutoMovieMotionHumanHostage.held` (escort held role); only `disarm` and `yieldWeapon` program admission are exercised in `packages/motions/src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.test.ts`. Escort playback verification remains pending.
