# src/primitives/human/authoring/balance/AutoMovieMotionHumanBalance.ts#AutoMovieMotionHumanBalance.lateralShift

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a lateral weight shift as a trunkLean operation aimed along the performer's heading with the authored signed distance and window, leaving the pose and centre of mass to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function only separates the authored window fields from the shift distance and builds the literal trunkLean operation with the fixed heading direction; it calls no helper and performs no body or balance arithmetic.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBalance.lateralShift declares: It declares a lateral weight shift as a trunkLean operation aimed along the performer's heading with the authored signed distance and window, leaving the pose and centre of mass to the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanBalance.test.ts ("AutoMovieMotionHumanBalance declarations", "lateralShift moves the hips by its signed distance over planted feet and returns") compiles AutoMovieMotionHumanBalance.lateralShift for both signs, checks the signed hip travel, planted soles, return, non-finite refusal, and shared verdicts and determinism; the public feature cases everyday-shift-weight-left, everyday-shift-weight-right, everyday-shift-weight-left-and-return and everyday-shift-weight-right-and-return exercise the same shift through the template.
