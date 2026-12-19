# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideMotorcycle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Combines approach and bar-held phases with an astride ride, foot rests and paired bar grips through CARRIED_RIDE; the compiler solves the motorcycle ride.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to handlebarRide with the literal astride posture and authored approach, duration, feet and grips, without computing lean or wheel motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanVehicleRiding.rideMotorcycle: Combines approach and bar-held phases with an astride ride, foot rests and paired bar grips through CARRIED_RIDE; the compiler solves the motorcycle ride. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts` ("vehicle riding rideMotorcycle refuses an unstaged motorcycle") exercises `AutoMovieMotionHumanVehicleRiding.rideMotorcycle` directly and asserts that vehicle riding rideMotorcycle refuses an unstaged motorcycle.
