# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.travel

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares walking or running a route between two instants with standing before and after as a travel operation carrying the arrival frame, via frames, pace, gait, facing, window and intermediate support for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function returns the literal travel declaration with the caller props unchanged and calls no helper; the compiler plans the route, stance and timing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.travel declares: It declares walking or running a route between two instants with standing before and after as a travel operation carrying the arrival frame, via frames, pace, gait, facing, window and intermediate support for the Motion compiler. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
