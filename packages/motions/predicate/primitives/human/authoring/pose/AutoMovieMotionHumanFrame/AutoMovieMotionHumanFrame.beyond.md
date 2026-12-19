# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.beyond

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Reads a level heel placement along the entry heading through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile beyond; the Motion compiler resolves obstacle room and landing.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.beyond dispatches the beyond query to AutoMovieMotionFrameCompiler.compile and passes its frame or finding straight through.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.beyond declares: Reads a level heel placement along the entry heading through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile beyond; the Motion compiler resolves obstacle room and landing. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
