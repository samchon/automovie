# src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.ts#AutoMovieMotionHumanSecondary.breath

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The breathing layer carries rate and exertion intervals for admission during performance preparation.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanSecondary.breath binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The breathing layer carries rate and exertion intervals for admission during performance preparation. The public SDK test "breath moves the trunk at its rate over a standing performer, changes in a bout of exertion and leaves the planted feet where they stand, and refuses a level, a recovery or an end out of range or a rate that is not positive" checks this. The test is in `packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.test.ts`. It plays a five-second stand through `AutoMovieMotionHumanPerformance.prepare` with and without the layer. It checks that both feet stay within the film's refinement resolution of the plain stand, while the neck moves away from it. It also checks that a rate of 30 moves the neck otherwise than a rate of 15, that a level-1 bout changes the breathing, and that the same input plays the same neck. Finally it checks the refusals at `exertion.level`, `exertion.recovery` and `exertion.end`, and the refusal at `rate` with no layer.
