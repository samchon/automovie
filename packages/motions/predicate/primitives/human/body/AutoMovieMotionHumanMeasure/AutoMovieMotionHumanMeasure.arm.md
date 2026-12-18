# src/primitives/human/body/AutoMovieMotionHumanMeasure.ts#AutoMovieMotionHumanMeasure.arm

## @evidence ../../../../../src/primitives/human/body/AutoMovieMotionHumanMeasure.ts#AutoMovieMotionHumanMeasure.arm

Motion primitive. `arm` returns a length in metres. It forwards the body and the end name to the motion compiler's `packages/motions/src/internal/motion-compiler/body-measure/measureHumanArm.ts#measureHumanArm`, which sums the upper arm and forearm and adds half or all of the hand. The primitive computes nothing.

`src/primitives/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile` takes the requested endpoint as the `arm` operand. The compatibility call applies the plan immediately, so the body measurements are read before it returns.
