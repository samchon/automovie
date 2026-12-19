# src/templates/carrier/AutoMovieMotionHumanVehicleCabin.ts#AutoMovieMotionHumanVehicleCabin.pilot

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the seated ride, yoke grip, instrument look and throttle swing through operateCabin and CARRIED_RIDE; the compiler solves the cockpit performance.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Forwards the authored yoke, instrument and throttle references with literal instrumentScan and adjustThrottle cue names, adding no control solve.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanVehicleCabin.pilot` keeps its promise: Composes the seated ride, yoke grip, instrument look and throttle swing through operateCabin and CARRIED_RIDE; the compiler solves the cockpit performance. The vehicle cabin shares the carrier support path checked by `carrier-car-get-in` in `src/executable/cases/feature/carrierFeatures.ts` and `ride-motorcycle-seated` in `rideFeatures.ts`; no dedicated cabin case exists yet.
