# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.affords

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns whether all authored prop conditions hold by applying src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile for the affords query to the occurrence; the Motion compiler evaluates the prop conditions.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.affords dispatches only to AutoMovieMotionFrameCompiler.compile with the caller's props; all site, articulation and condition evaluation runs inside the compiler's frame service.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.affords declares: Returns whether all authored prop conditions hold by applying src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile for the affords query to the occurrence; the Motion compiler evaluates the prop conditions. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
