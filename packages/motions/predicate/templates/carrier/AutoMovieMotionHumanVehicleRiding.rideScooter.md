# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideScooter

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Combines approach and bar-held phases with a seated ride, floorboard feet and paired bar grips through CARRIED_RIDE; the compiler solves the scooter ride.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to handlebarRide with the literal seat posture and authored approach, duration, feet and grips, deriving no scooter or lean motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanVehicleRiding.rideScooter` keeps its promise: Combines approach and bar-held phases with a seated ride, floorboard feet and paired bar grips through CARRIED_RIDE; the compiler solves the scooter ride. The namespace SDK cases in `packages/motions/src/executable/cases/feature/rideFeatures.ts` (ride-motorcycle-seated) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
