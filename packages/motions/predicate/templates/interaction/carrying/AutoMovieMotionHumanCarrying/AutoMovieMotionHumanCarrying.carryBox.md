# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.carryBox

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Both hands follow the authored box pose as the last step arrives.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates props to carry with type set to "box" so moveHeld uses "hand" orientation along props.route toward props.arrival. Computes no box-tilt kinematics, grip-offset derivation or loaded footstep planning.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCarrying.carryBox requests this outcome. AutoMovieMotionHumanCarrying.remaining.test.ts requests program admission or missing-prop refusal. Displayed grip and support continuity still require playback verification.
