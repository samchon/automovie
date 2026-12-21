# src/primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring.ts#AutoMovieMotionHumanAuthoring.over

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the caller's IAutoMovieMotionHumanPartInput declaration with the earlier part slot indices copied into its `over` field; the Motion compiler solves the operation on the body those earlier parts moved.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanAuthoring.over only spreads the given part declaration and writes its `over` slot list, calling no helper and computing no pose or ordering; the compiler owns application order and the solve over the beneath parts.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"over attaches earlier part names without mutating the input part and admits in a human program"` in `packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring.test.ts` verifies `AutoMovieMotionHumanAuthoring.over` returns a fresh part with earlier part names attached and admits it through `AutoMovieCompiler.motion.program`.
