# src/primitives/human/body/AutoMovieMotionHumanMeasure.ts#AutoMovieMotionHumanMeasure.arm

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Measures the straight arm from the shoulder to the authored wrist, palm or tip endpoint through src/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile for the arm query.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanMeasure.arm dispatches the arm query to AutoMovieMotionBodyCompiler.compile and returns the compiler's measureHumanArm length without summing segments locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanMeasure.arm declares: Measures the straight arm from the shoulder to the authored wrist, palm or tip endpoint through AutoMovieMotionBodyCompiler.compile for the arm query. The public SDK test packages/motions/src/primitives/human/body/AutoMovieMotionHumanMeasure.test.ts ("arm measures the straight shoulder chain to wrist, palm and tip for small and large bodies") calls arm for wrist, palm and tip on average and small fixture bodies, checks the default equals wrist, palm adds half the hand length to the wrist, tip adds the other half, all lengths stay positive, and the small body's tip is shorter than the average body's.
