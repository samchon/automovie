# src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.swipe

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Without a context it returns the `traceSwipe` declaration of a straight index-pad swipe on a screen; with a context it returns the Motion compiler's prepared part or refusal from `src/internal/motion-compiler/path/prepareTraceSwipe.ts#prepareTraceSwipe`.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The immediate branch only wraps props as `traceSwipe`; the context branch delegates to the compiler's `prepareTraceSwipe` service, which converts the declared instants and calls `src/internal/trace-placement/prepareHumanTraceSwipe.ts#prepareHumanTraceSwipe`. The primitive itself calculates no path or time; the compiler service owns that preparation (compiler-service dependency remains with the Motion compiler owner).

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanTrace.swipe` keeps its promise: Motion primitive. Without a context it returns the `traceSwipe` declaration of a straight index-pad swipe on a screen; with a context it returns the Motion compiler's prepared part or refusal from `src/internal/motion-compiler/path/prepareTraceSwipe.ts#prepareTraceSwipe`. The SDK test coverage in `packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.test.ts` (A swipe puts the index pad on the screen) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
