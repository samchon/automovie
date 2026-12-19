# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideMotorcycle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Combines approach and bar-held phases with an astride ride, foot rests and paired bar grips through CARRIED_RIDE; the compiler solves the motorcycle ride.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to handlebarRide with the literal astride posture and authored approach, duration, feet and grips, without computing lean or wheel motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanVehicleRiding.rideMotorcycle: Combines approach and bar-held phases with an astride ride, foot rests and paired bar grips through CARRIED_RIDE; the compiler solves the motorcycle ride. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts` ("vehicle riding rideMotorcycle refuses an unstaged motorcycle") calls `AutoMovieMotionHumanVehicleRiding.rideMotorcycle` on the seat, footrest and grip sites of prop `bike`, its params cast past the type, in the `humanTemplateFixture` context, which stages an average performer and a partner standing 0.52 m ahead but no prop, and asserts that the result is refused with a finding whose path is not empty. It does not check which parameter the refusal names. No case rides a staged motorcycle with this action (`ride-motorcycle-seated` plays `rideSeated`), so the ride itself is unmeasured.
