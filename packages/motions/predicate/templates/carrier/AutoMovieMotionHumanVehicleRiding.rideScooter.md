# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideScooter

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Combines approach and bar-held phases with a seated ride, floorboard feet and paired bar grips through CARRIED_RIDE; the compiler solves the scooter ride.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to handlebarRide with the literal seat posture and authored approach, duration, feet and grips, deriving no scooter or lean motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanVehicleRiding.rideScooter: Combines approach and bar-held phases with a seated ride, floorboard feet and paired bar grips through CARRIED_RIDE; the compiler solves the scooter ride. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts` ("vehicle riding rideScooter refuses an unstaged scooter") calls `AutoMovieMotionHumanVehicleRiding.rideScooter` on the seat, foot and grip sites of prop `scooter`, its params cast past the type, in the `humanTemplateFixture` context, which stages an average performer and a partner standing 0.52 m ahead but no prop, and asserts that the result is refused with a finding whose path is not empty. It does not check which parameter the refusal names. No case rides a staged scooter, so the ride itself is unmeasured.
