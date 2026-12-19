# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideScooter

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Combines approach and bar-held phases with a seated ride, floorboard feet and paired bar grips through CARRIED_RIDE; the compiler solves the scooter ride.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to handlebarRide with the literal seat posture and authored approach, duration, feet and grips, deriving no scooter or lean motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanVehicleRiding.rideScooter: Combines approach and bar-held phases with a seated ride, floorboard feet and paired bar grips through CARRIED_RIDE; the compiler solves the scooter ride. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts` ("vehicle riding rideScooter refuses an unstaged scooter") exercises `AutoMovieMotionHumanVehicleRiding.rideScooter` directly and asserts that vehicle riding rideScooter refuses an unstaged scooter.
