# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.measureRise

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the length of a phase of a bound rise as an operation-length reference naming the standUp operation and optional start and end events, which the Motion compiler resolves.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function constructs the literal operation length object by spreading the span beside the operation and calls no helper or arithmetic.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.measureRise declares: It declares the length of a phase of a bound rise as an operation-length reference naming the standUp operation and optional start and end events, which the Motion compiler resolves. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("standUp rises from a fixed seat to standing and measureRise times a phase from it") verifies AutoMovieMotionHumanBase.measureRise through AutoMovieMotionCompiler.human by timing phases of a bound standUp from its seatOff and standing events and checking that the measured rise compiles with the authored end.
