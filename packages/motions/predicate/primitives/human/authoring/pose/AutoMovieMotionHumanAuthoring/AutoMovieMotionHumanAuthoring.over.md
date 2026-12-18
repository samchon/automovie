# src/primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring.ts#AutoMovieMotionHumanAuthoring.over

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the caller's IAutoMovieMotionHumanPartInput declaration with the earlier part slot indices copied into its `over` field; the Motion compiler solves the operation on the body those earlier parts moved.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanAuthoring.over only spreads the given part declaration and writes its `over` slot list, calling no helper and computing no pose or ordering; the compiler owns application order and the solve over the beneath parts.
