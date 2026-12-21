# src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.swipe

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Declares an index-pad swipe stroke across a surface between two authored shares; the Motion compiler solves the fingertip trajectory.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds the literal swipe operation from the caller's surface, hand, shares, and timing names without computing coordinates.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"swipe declares an index-pad stroke across the screen between two authored shares"` in `packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.test.ts` constructs `AutoMovieMotionHumanTrace.swipe`, checks its declaration structure, and admits it through `AutoMovieCompiler.motion.program`.
