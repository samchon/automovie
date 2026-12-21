# src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.hold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The holder leads the route with the requested partner holds and optional weapon point.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Calls escort(props, "holder") to combine a travel operand along props.route, an optional live-tracking reachArm for props.weapon and a "lead" meetingLink with props.holds between "held" and "loosed". Computes no escort spacing, aim vectors or coupled gait kinematics.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHostage.hold requests this outcome. AutoMovieMotionHumanGrappling.test.ts requests program admission for both disarm roles and counts transfers. Escort playback remains unverified.
