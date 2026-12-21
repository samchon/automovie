# src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.hold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The holder leads the route with the requested partner holds and optional weapon point.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Calls escort(props, "holder") to combine a travel operand along props.route, an optional live-tracking reachArm for props.weapon and a "lead" meetingLink with props.holds between "held" and "loosed". Computes no escort spacing, aim vectors or coupled gait kinematics.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No live public SDK playback test yet covers `AutoMovieMotionHumanHostage.hold` (escort hold); only `disarm` and `yieldWeapon` program admission are exercised in `packages/motions/src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.test.ts`. Escort playback verification remains pending.
