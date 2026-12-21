# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.liftTwoHand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Both grips stay occupied as the prop rises to the requested height.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds a moveHeld operand targeting the prop root y coordinate from props.height via a proportional frame target, paired with both-hand grip claims (end "after") and fixed move and arrive phases. Computes no lifting forces, torso counterbalance or bilateral wrist trajectories.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCarrying.liftTwoHand requests this outcome. AutoMovieMotionHumanCarrying.remaining.test.ts requests program admission or missing-prop refusal. Displayed grip and support continuity still require playback verification.
