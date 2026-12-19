# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.measureSwim

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the length of a phase of a bound swim as an operation-length reference naming the swim and optional start and end events for the Motion compiler to measure.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body builds only the literal operation length record from the swim reference and optional span, calling no helper or duration calculation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.measureSwim declares: It declares the length of a phase of a bound swim as an operation-length reference naming the swim and optional start and end events for the Motion compiler to measure. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("swim and measureSwim keep the immersed base and time whole strokes") verifies AutoMovieMotionHumanBase.measureSwim through AutoMovieMotionCompiler.human by sizing the swim phase from the bound swim and checking that the compiled immersed motion publishes both stroke events over that measured span.
