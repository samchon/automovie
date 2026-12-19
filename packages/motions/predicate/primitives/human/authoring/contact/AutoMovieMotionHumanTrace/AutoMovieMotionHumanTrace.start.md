# src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.start

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It names the first point of a path as an offset frame target for an approach goal, returning the Motion compiler's result from `src/internal/motion-compiler/path/prepareTraceStart.ts#prepareTraceStart`.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls the compiler's `prepareTraceStart` service, which lays out the path through `src/internal/trace-timing/humanTracePathLayout.ts#humanTracePathLayout` and returns the first point as an offset target. The primitive computes no point itself; path layout belongs to the compiler-owned service.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanTrace.start` keeps its promise: Motion primitive. It names the first point of a path as an offset frame target for an approach goal, returning the Motion compiler's result from `src/internal/motion-compiler/path/prepareTraceStart.ts#prepareTraceStart`. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
