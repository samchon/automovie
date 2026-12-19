# src/primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring.ts#AutoMovieMotionHumanAuthoring.over

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the caller's IAutoMovieMotionHumanPartInput declaration with the earlier part slot indices copied into its `over` field; the Motion compiler solves the operation on the body those earlier parts moved.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanAuthoring.over only spreads the given part declaration and writes its `over` slot list, calling no helper and computing no pose or ordering; the compiler owns application order and the solve over the beneath parts.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanAuthoring.over declares: Returns the caller's IAutoMovieMotionHumanPartInput declaration with the earlier part slot indices copied into its over field. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring.test.ts ("over records the supplied earlier slots on a fresh input declaration") calls over with an input declaring earlier index 9 and slots [0, 1], checks a fresh declaration preserves type, operation, index and stopOnRefusal, replaces over with [0, 1], leaves the caller's input unchanged at [9], and accepts an empty slot list.
