# src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.along

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Declares a held effector tracing an authored polyline over a named window; the Motion compiler solves the path timing and limb trajectory.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Wraps the caller's props directly in the literal `traceAlong` operation without interpolating path points or durations.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"along declares a held-effector polyline trace over its named window"` in `packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.test.ts` constructs `AutoMovieMotionHumanTrace.along`, verifies its `traceAlong` declaration fields, and admits it through `AutoMovieCompiler.motion.program`. Played tip-on-path accuracy is exercised in writing and wiping feature cases rather than this unit test.
