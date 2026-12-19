# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.travel

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares walking or running a route between two instants with standing before and after as a travel operation carrying the arrival frame, via frames, pace, gait, facing, window and intermediate support for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function returns the literal travel declaration with the caller props unchanged and calls no helper; the compiler plans the route, stance and timing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.travel declares: It declares walking or running a route between two instants with standing before and after as a travel operation carrying the arrival frame, via frames, pace, gait, facing, window and intermediate support for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("travel walks to the target and stands, while a too-short window is refused") verifies AutoMovieMotionHumanBase.travel through AutoMovieMotionCompiler.human: the walk arrives with the hips over the authored target and ends standing with deterministic continuous in-range posture, while a too-short window is refused on the from axis.
