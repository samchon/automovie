# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.fit

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an opening and remaining duration from src/internal/phase-clock/fitHumanPhaseDuration.ts#fitHumanPhaseDuration using the caller's total, opening and optional minimum under the cited OpenTimelineIO clamp.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.fit calls fitHumanPhaseDuration, which evaluates Math.min(opening,total) and Math.max(minimum,total-opening) on three scalar parameters only; it reads no body or scene and hides no motion calculation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPhases.fit declares: Returns an opening and remaining duration from src/internal/phase-clock/fitHumanPhaseDuration.ts#fitHumanPhaseDuration using the caller's total, opening and optional minimum under the cited OpenTimelineIO clamp. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
