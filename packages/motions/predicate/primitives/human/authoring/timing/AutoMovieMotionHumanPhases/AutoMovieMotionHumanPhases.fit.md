# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.fit

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an opening and remaining duration from src/internal/phase-clock/fitHumanPhaseDuration.ts#fitHumanPhaseDuration using the caller's total, opening and optional minimum under the cited OpenTimelineIO clamp.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.fit calls fitHumanPhaseDuration, which evaluates Math.min(opening,total) and Math.max(minimum,total-opening) on three scalar parameters only; it reads no body or scene and hides no motion calculation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPhases.fit splits a total duration into an opening and the tail after it. The public SDK test packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.test.ts ("fit clips an opening to the total and keeps at least the minimum tail") asserts a 2 s total with a 0.5 s opening gives opening 0.5 and remaining 1.5, a 3 s opening is clipped to 2 with no tail, a 1.2 s opening with a 1.5 s minimum keeps a 1.5 s tail, and a zero minimum leaves the ordinary split.
