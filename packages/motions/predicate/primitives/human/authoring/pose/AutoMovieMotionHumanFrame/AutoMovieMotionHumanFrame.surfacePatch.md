# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.surfacePatch

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionFrameTargetSurfacePatch declaration { type: "surfacePatch", ...props } with the caller's surface and placement; the Motion compiler evaluates the patch.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.surfacePatch copies its props into the literal surfacePatch declaration and calls no helper or computed placement.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.surfacePatch declares: Returns the IAutoMovieMotionFrameTargetSurfacePatch declaration { type: "surfacePatch", ...props } with the caller's surface and placement; the Motion compiler evaluates the patch. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
