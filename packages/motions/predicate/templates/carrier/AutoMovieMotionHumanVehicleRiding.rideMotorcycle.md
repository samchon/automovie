# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideMotorcycle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Combines approach and bar-held phases with an astride ride, foot rests and paired bar grips through CARRIED_RIDE; the compiler solves the motorcycle ride.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to handlebarRide with the literal astride posture and authored approach, duration, feet and grips, without computing lean or wheel motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanVehicleRiding.rideMotorcycle` keeps its promise: Combines approach and bar-held phases with an astride ride, foot rests and paired bar grips through CARRIED_RIDE; the compiler solves the motorcycle ride. The namespace SDK cases in `packages/motions/src/executable/cases/feature/rideFeatures.ts` (ride-motorcycle-seated) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
