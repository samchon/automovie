# src/primitives/human/authoring/pose/AutoMovieMotionHumanLimits.ts#AutoMovieMotionHumanLimits.narrow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPartJointLimits declaration { type: "jointLimits", props }; the Motion compiler's jointLimits operation checks the ranges against the body's own and holds them over the window when `compiler.motion.prepare` compiles the performance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanLimits.narrow wraps the caller's ranges and instants under the jointLimits tag; it compares, times and clamps nothing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"narrow declares narrowed clinical joint ranges over an interval and admits in a human program"` in `packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanLimits.test.ts` verifies `AutoMovieMotionHumanLimits.narrow` emits the narrowed clinical joint range declaration and admits it through `AutoMovieCompiler.motion.program`.
