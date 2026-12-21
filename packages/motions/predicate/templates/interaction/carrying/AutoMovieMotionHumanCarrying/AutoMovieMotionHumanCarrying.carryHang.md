# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.carryHang

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Each loaded hand lowers its prop to the supplied body-relative pose and holds it there.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Maps props.loads through hanging into custodyMove operands keyed at "arrive" and "end" in the "root" frame on an "entered" base with fixed move and arrive phases. Computes no arm-swing pendulums, load-sag offsets or grasp IK.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCarrying.carryHang requests this outcome. AutoMovieMotionHumanCarrying.remaining.test.ts requests program admission or missing-prop refusal. Displayed grip and support continuity still require playback verification.
