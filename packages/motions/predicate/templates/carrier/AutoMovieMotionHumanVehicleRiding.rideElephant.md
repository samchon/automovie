# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideElephant

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Follow the declared astride seat for the entire interval.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanVehicleRiding.rideElephant binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The passing test `"vehicle riding rideElephant refuses an unstaged elephant saddle"` in `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts` runs `AutoMovieMotionHumanVehicleRiding.rideElephant` through `AutoMovieCompiler.motion.prepare` without staging `elephant` and verifies a refusal with a non-empty finding path naming `"elephant"`. Staged elephant-saddle playback is not exercised by this unit test.
