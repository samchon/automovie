# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.armOffset

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the arm-relative landmark vector from src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile armOffset query for the chosen side, share and radius; the Motion compiler scales it on the body.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.armOffset calls AutoMovieMotionFrameCompiler.compile with the authored arm-offset arguments and returns its result without local arithmetic on the skeleton.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.armOffset declares: Returns the arm-relative landmark vector from AutoMovieMotionFrameCompiler.compile armOffset query for the chosen side, share and radius, scaling it on the body. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.test.ts ("distance and armOffset scale body lengths and mirror the lateral offset by side") calls armOffset for left and right with the same share and a nonzero radius, checks the lateral components mirror by side, the y and z components scale by the measured arm length, and adding radius increases the outward lateral component by that radius.
