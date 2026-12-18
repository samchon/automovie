# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideSeated

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the seated ride with named foot rests, hand grips, optional seat cycle and equestrian motion through CARRIED_RIDE; the compiler solves the ride.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to seatedRide, which only assembles literal phases, ride, footPlant, gripOn and seatCycle operand records from authored params, without fitting the seat.
