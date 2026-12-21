# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.kitesurf

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The board bears both feet under the supplied kite pull while the hands reach the control bar.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanVehicleRiding.kitesurf binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The passing test `"vehicle riding kitesurf refuses an unstaged kiteboard"` in `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts` runs `AutoMovieMotionHumanVehicleRiding.kitesurf` through `AutoMovieCompiler.motion.prepare` without staging `deck` and verifies a refusal with a non-empty finding path naming `"deck"`. Staged kiteboard playback is not exercised by this unit test.
