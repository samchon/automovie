# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.travel

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares walking or running a route between two instants with standing before and after as a travel operation carrying the arrival frame, via frames, pace, gait, facing, window and intermediate support for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function returns the literal travel declaration with the caller props unchanged and calls no helper; the compiler plans the route, stance and timing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"travel and route walk straight to the destination with explicit step parameters"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` plays `AutoMovieMotionHumanBase.travel` through `AutoMovieCompiler.motion.prepare`, verifying straight-line travel to the authored destination.
