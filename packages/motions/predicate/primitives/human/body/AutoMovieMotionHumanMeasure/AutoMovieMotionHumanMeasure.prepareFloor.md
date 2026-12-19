# src/primitives/human/body/AutoMovieMotionHumanMeasure.ts#AutoMovieMotionHumanMeasure.prepareFloor

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the reader of the floor height under the entered feet through src/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile for the floor query on the body's measure source.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanMeasure.prepareFloor delegates to AutoMovieMotionBodyCompiler.compile and returns the compiler's floor reader; ankle selection occurs in the compiler service.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanMeasure.prepareFloor declares: Prepares the reader of the floor height under the entered feet through AutoMovieMotionBodyCompiler.compile for the floor query on the body's measure source. The public SDK test packages/motions/src/primitives/human/body/AutoMovieMotionHumanMeasure.test.ts ("prepareFloor reads the floor under the lower entered ankle") calls prepareFloor with entered feet at two ankle heights, checks the result equals the lower ankle's height minus the body's ankle height independent of foot order, and checks that raising both ankles by 0.25 m raises the floor equally.
