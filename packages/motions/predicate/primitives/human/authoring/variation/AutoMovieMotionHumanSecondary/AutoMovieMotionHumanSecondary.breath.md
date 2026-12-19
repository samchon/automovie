# src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.ts#AutoMovieMotionHumanSecondary.breath

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It hands the authored resting rate and bouts of exertion to the compiler entry point `AutoMovieMotionLayerCompiler.breath`, which admits the breathing layer or refuses it, and returns that result unchanged. The performance lays the admitted layer over every action of the performer.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanSecondary.breath only forwards its options to `AutoMovieMotionLayerCompiler.breath`; it computes no breathing rhythm, amplitude or bout drive itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanSecondary.breath declares breathing that moves the trunk at the stated rate, changes during a bout of exertion and leaves planted feet where they stand. It refuses a bout level outside 0 to 1, a recovery that is not positive, an end before its start, and a rate that is not positive. The public SDK test "breath moves the trunk at its rate over a standing performer, changes in a bout of exertion and leaves the planted feet where they stand, and refuses a level, a recovery or an end out of range or a rate that is not positive" checks this. The test is in `packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.test.ts`. It plays a five-second stand through `AutoMovieMotionHumanPerformance.prepare` with and without the layer. It checks that both feet stay within the film's refinement resolution of the plain stand, while the neck moves away from it. It also checks that a rate of 30 moves the neck otherwise than a rate of 15, that a level-1 bout changes the breathing, and that the same input plays the same neck. Finally it checks the refusals at `exertion.level`, `exertion.recovery` and `exertion.end`, and the refusal at `rate` with no layer.
