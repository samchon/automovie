# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.measureScoot

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the length of a phase of a bound seat shift as an operation-length reference naming the scoot operation and optional start and end events for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It returns the literal operation length record built from the operation and chosen span and performs no arithmetic or helper call.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.measureScoot declares: It declares the length of a phase of a bound seat shift as an operation-length reference naming the scoot operation and optional start and end events for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("scoot shifts along a seat and measureScoot times its phases") verifies AutoMovieMotionHumanBase.measureScoot through AutoMovieMotionCompiler.human by timing the ready, seatOff and seatContact phases of a bound scoot and checking that the measured shift compiles to its seated end.
