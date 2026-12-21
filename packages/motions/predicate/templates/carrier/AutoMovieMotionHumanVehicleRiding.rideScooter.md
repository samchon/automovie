# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideScooter

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The seated rider places both soles on the floorboard sites and grips both moving handlebar sites.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanVehicleRiding.rideScooter binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The passing test `"vehicle riding rideScooter refuses an unstaged scooter"` in `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts` runs `AutoMovieMotionHumanVehicleRiding.rideScooter` through `AutoMovieCompiler.motion.prepare` without staging `scooter` and verifies a refusal with a non-empty finding path naming `"scooter"`. Staged scooter playback is exercised in Gallery vehicle checks rather than this unit test.
