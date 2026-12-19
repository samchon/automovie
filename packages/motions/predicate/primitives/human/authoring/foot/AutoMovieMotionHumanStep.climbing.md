# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.climbing

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the length of a phase of a bound stair climb as an operation-length reference naming the climb and optional start and end events, left for the Motion compiler to measure.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It returns only the literal operation length record built from the climb reference and the supplied span and calls no arithmetic or helper; timing is computed by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanStep.climbing declares: It declares the length of a phase of a bound stair climb as an operation-length reference naming the climb and optional start and end events, left for the Motion compiler to measure. The public SDK test packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.test.ts ("AutoMovieMotionHumanStep declarations", "climbing times a climb phase to its natural duration") compiles AutoMovieMotionHumanStep.climbing references for stepByStep and whole-flight phases, checks the arrival events, natural phase timing and shared verdicts and determinism; the public feature cases terrain-climb-stairs-up, terrain-climb-stairs-down and terrain-climb-stairs-up-step-by-step time their stair climbs through it.
