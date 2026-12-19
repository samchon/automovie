# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareFace

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares a reader of a prop surface's frame and finite outline where a body bears through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile face; the Motion compiler resolves the surface.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.prepareFace dispatches the face query with prop and site to the frame compiler and exposes its result or null finding; it computes no outline.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.prepareFace declares: Prepares a reader of a prop surface's frame and finite outline where a body bears through AutoMovieMotionFrameCompiler.compile face. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.test.ts ("prepareDistance, prepareLevel, prepareFace and prepareRelative read frames at seconds") prepares the face reader for a translated board's named top surface, checks the returned frame position and finite outline, checks a missing site returns null, and checks an absent prop reports an affordance finding.
