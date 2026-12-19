# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.measureLocomote

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the length of a phase of a bound locomotion as an operation-length reference naming the operation and optional start and end events for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It returns the literal operation length record with the supplied span spread beside the operation and calls no helper; the compiler evaluates the duration.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanStep.measureLocomote declares: It declares the length of a phase of a bound locomotion as an operation-length reference naming the operation and optional start and end events for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.test.ts ("AutoMovieMotionHumanStep declarations", "measureLocomote times a phase from a locomotion") compiles a clock using AutoMovieMotionHumanStep.measureLocomote, checks the path arrival, duration growth with path length, and shared verdicts and determinism; the public feature cases terrain-medium-walk-firm, terrain-medium-walk-water and terrain-medium-walk-sand time the same operation this way.
