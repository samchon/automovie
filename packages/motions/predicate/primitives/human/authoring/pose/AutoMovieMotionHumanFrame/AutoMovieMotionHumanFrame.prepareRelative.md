# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareRelative

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares a reader for a target frame expressed in another target's frame via src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile relative; the Motion compiler resolves both moving frames.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.prepareRelative forwards target and in to the frame compiler's relative query and returns its reader without frame arithmetic.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.prepareRelative declares: Prepares a reader for a target frame expressed in another target's frame via AutoMovieMotionFrameCompiler.compile relative while resolving both moving frames. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.test.ts ("prepareDistance, prepareLevel, prepareFace and prepareRelative read frames at seconds") prepares a relative transform of a world target in translated and 90-degree-yawed world frames, checks the translated result subtracts the frame origin, and checks the rotated result applies the inverse frame rotation to the target.
