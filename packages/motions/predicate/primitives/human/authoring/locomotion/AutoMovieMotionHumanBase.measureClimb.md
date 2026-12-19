# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.measureClimb

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the length of a phase of a bound climb as an operation-length reference naming the climb operation and optional start and end events for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It returns the literal operation length object built from the climb and chosen span and performs no helper call or timing arithmetic.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.measureClimb declares: It declares the length of a phase of a bound climb as an operation-length reference naming the climb operation and optional start and end events for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("climb crosses a level rope and measureClimb times the course") verifies AutoMovieMotionHumanBase.measureClimb through AutoMovieMotionCompiler.human by sizing the climb phase from the climb operation and checking that the compiled climb lasts that measured span with its grips and move events.
