# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.route

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the length of a phase of a bound route as an operation-length reference naming the travel operation and optional start and end events for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It returns the literal operation length record with the chosen span spread beside the travel and performs no helper work or duration computation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"travel and route walk straight to the destination with explicit step parameters"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` plays `AutoMovieMotionHumanBase.route` through `AutoMovieCompiler.motion.prepare`, verifying straight-line travel to the authored destination.
