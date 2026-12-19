# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.unicycle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Combines a pedal-duration seated ride with live left and right foot plants on the supplied pedal sites through CARRIED_RIDE; the compiler solves balance and pedaling.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds literal pedal phase, ride posture and footPlant records from the authored duration, seat and pedal sites, without solving wheel or balance motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanVehicleRiding.unicycle` keeps its promise: Combines a pedal-duration seated ride with live left and right foot plants on the supplied pedal sites through CARRIED_RIDE; the compiler solves balance and pedaling. The namespace SDK cases in `packages/motions/src/executable/cases/feature/rideFeatures.ts` (ride-motorcycle-seated) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
