# src/primitives/human/authoring/balance/AutoMovieMotionHumanBalance.ts#AutoMovieMotionHumanBalance.lateralShift

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a lateral weight shift as a `trunkLean` operation aimed along the performer's heading with the authored signed distance and window, leaving the pose and centre of mass to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function only separates the authored window fields from the shift distance and builds the literal `trunkLean` operation with the fixed heading direction; it calls no helper and performs no body or balance arithmetic.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"lateralShift preserves signed distance and rise/fall windows on the declared clock"` in `packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanBalance.test.ts` constructs `AutoMovieMotionHumanBalance.lateralShift` for both signs and rise/fall windows, verifies the emitted `trunkLean` declaration, and admits it through `AutoMovieCompiler.motion.program`. The feature cases `everyday-shift-weight-left`, `everyday-shift-weight-right`, `everyday-shift-weight-left-and-return`, and `everyday-shift-weight-right-and-return` play the shift through the everyday template.
