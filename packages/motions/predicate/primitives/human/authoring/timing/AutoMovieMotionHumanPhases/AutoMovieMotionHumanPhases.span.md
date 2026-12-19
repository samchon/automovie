# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.span

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Reads the elapsed seconds between two named instants from src/internal/phase-clock/readHumanPhaseSpan.ts#readHumanPhaseSpan by subtracting the prepared clock's time values.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.span calls compiler-shared readHumanPhaseSpan, which reads phases.time(end) minus phases.time(start) from the supplied prepared clock; it computes no clock and the same reader is used by the compiler's support foot-plant path.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPhases.span reads the seconds between two instants of a clock. The public SDK test packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.test.ts ("span reads the signed seconds between two instants of a clock, and pause names increasing seconds") asserts that on a clock with start and raise at 0 s, hold at 0.5 s and end at 1.25 s, start to end reads 1.25 s, raise to hold 0.5 s and end to raise -1.25 s.
