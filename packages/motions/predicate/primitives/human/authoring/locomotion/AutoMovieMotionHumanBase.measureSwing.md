# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.measureSwing

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the length of a phase of a bound swing as an operation-length reference naming the swing and optional start and end events, defaulting to the bottom1 to bottom2 span, for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It builds the literal operation length record from the operation and supplied span or fixed bottom default and calls no helper; gravity-derived timing remains compiler work.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.measureSwing declares: It declares the length of a phase of a bound swing as an operation-length reference naming the swing and optional start and end events, defaulting to the bottom1 to bottom2 span, for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("swing swings from its grips, and measureSwing's span sizes a half period") verifies AutoMovieMotionHumanBase.measureSwing through AutoMovieMotionCompiler.human by timing two half-period swing phases from the bound swing and checking that the compiled period matches twice the measured bottom1-to-bottom2 span.
