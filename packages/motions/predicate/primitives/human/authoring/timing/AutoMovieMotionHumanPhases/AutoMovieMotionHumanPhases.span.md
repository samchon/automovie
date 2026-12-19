# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.span

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Reads the elapsed seconds between two named instants from src/internal/phase-clock/readHumanPhaseSpan.ts#readHumanPhaseSpan by subtracting the prepared clock's time values.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.span calls compiler-shared readHumanPhaseSpan, which reads phases.time(end) minus phases.time(start) from the supplied prepared clock; it computes no clock and the same reader is used by the compiler's support foot-plant path.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPhases.span declares: Reads the elapsed seconds between two named instants from src/internal/phase-clock/readHumanPhaseSpan.ts#readHumanPhaseSpan by subtracting the prepared clock's time values. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
