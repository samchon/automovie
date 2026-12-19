# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.surfacePatch

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionFrameTargetSurfacePatch declaration { type: "surfacePatch", ...props } with the caller's surface and placement; the Motion compiler evaluates the patch.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.surfacePatch copies its props into the literal surfacePatch declaration and calls no helper or computed placement.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.surfacePatch declares: Returns the IAutoMovieMotionFrameTargetSurfacePatch declaration { type: "surfacePatch", ...props } with the caller's surface and placement. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.test.ts ("surfacePatch carries the caller's surface placement and of frame") calls surfacePatch with a site target and offset placement, checks the returned declaration has type surfacePatch, preserves of and placement, and is a fresh object.
