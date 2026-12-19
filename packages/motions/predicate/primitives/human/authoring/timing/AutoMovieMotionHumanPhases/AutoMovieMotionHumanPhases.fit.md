# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.fit

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an opening and remaining duration from src/internal/phase-clock/fitHumanPhaseDuration.ts#fitHumanPhaseDuration using the caller's total, opening and optional minimum under the cited OpenTimelineIO clamp.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.fit calls fitHumanPhaseDuration, which evaluates Math.min(opening,total) and Math.max(minimum,total-opening) on three scalar parameters only; it reads no body or scene and hides no motion calculation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPhases.fit splits a total duration into an opening duration and remaining tail around the requested minimum. The public SDK test 'fits an opening inside the total and keeps at least the minimum tail' in packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.test.ts verifies clamping the opening to the total, the minimum tail and the ordinary split.
