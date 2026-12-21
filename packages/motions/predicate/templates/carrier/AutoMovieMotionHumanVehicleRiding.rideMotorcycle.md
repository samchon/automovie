# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideMotorcycle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The rider sits astride the moving seat, places both feet on the authored footrests and grips both moving handlebar sites.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanVehicleRiding.rideMotorcycle binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The passing test `"vehicle riding rideMotorcycle refuses an unstaged motorcycle"` in `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts` runs `AutoMovieMotionHumanVehicleRiding.rideMotorcycle` through `AutoMovieCompiler.motion.prepare` without staging `bike` and verifies a refusal with a non-empty finding path naming `"bike"`. Staged motorcycle playback is exercised by feature case `ride-motorcycle-seated` and Gallery vehicle checks rather than this unit test.
