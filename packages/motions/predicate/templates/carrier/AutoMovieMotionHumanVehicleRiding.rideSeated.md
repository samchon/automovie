# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideSeated

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the seated ride with named foot rests, hand grips, optional seat cycle and equestrian motion through CARRIED_RIDE; the compiler solves the ride.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to seatedRide, which only assembles literal phases, ride, footPlant, gripOn and seatCycle operand records from authored params, without fitting the seat.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanVehicleRiding.rideSeated` keeps its promise: Composes the seated ride with named foot rests, hand grips, optional seat cycle and equestrian motion through CARRIED_RIDE; the compiler solves the ride. The SDK case `ride-motorcycle-seated` in `packages/motions/src/executable/cases/feature/rideFeatures.ts` exercises the seated rider following the moving bike, both hand grips and the shared motion bounds of joint limits, clearance, continuity and determinism.
