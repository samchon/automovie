# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideSeated

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A seated or astride ride uses the selected carrier root or seat, both named footrests and a grip approach inside the ride duration. Posting and jump cues require a separate compiler law.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanVehicleRiding.rideSeated binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanVehicleRiding.rideSeated: Composes the seated ride with named foot rests, hand grips, optional seat cycle and equestrian motion through CARRIED_RIDE; the compiler solves the ride. The feature case `ride-motorcycle-seated` in `packages/motions/src/executable/cases/feature/rideFeatures.ts` stands an average rider beside the seat of a stock motorcycle `bike` that stands until second 4.6, then pulls away at 0.6 m/s² up to 0.5 m/s. The rider sits on the prepared `seat` for 0.25 seconds and then plays `rideSeated` on `bike` for 10 seconds, with the hands on `leftGrip` and `rightGrip` and the feet on `leftFootrest` and `rightFootrest`. It requires the hips to travel along the floor from the end of the sit to the end of the film by at least the shared site tolerance, and each grip socket to meet its bar grip site at the end of the film.
