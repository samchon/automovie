# src/templates/carrier/AutoMovieMotionHumanVehicleCabin.ts#AutoMovieMotionHumanVehicleCabin.drive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the seated ride, steering-rim grip, mirror look and selector swing through operateCabin and CARRIED_RIDE; the compiler solves the cabin performance.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Passes the authored wheel, mirror and selector references with literal scan and stroke cue names to operateCabin, which only assembles operand declarations.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanVehicleCabin.drive` keeps its promise: Composes the seated ride, steering-rim grip, mirror look and selector swing through operateCabin and CARRIED_RIDE; the compiler solves the cabin performance. The vehicle cabin shares the carrier support path checked by `carrier-car-get-in` in `src/executable/cases/feature/carrierFeatures.ts` and `ride-motorcycle-seated` in `rideFeatures.ts`; no dedicated cabin case exists yet.
