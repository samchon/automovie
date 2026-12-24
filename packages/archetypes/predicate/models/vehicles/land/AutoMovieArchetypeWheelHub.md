# src/models/vehicles/land/AutoMovieArchetypeWheelHub.ts#AutoMovieArchetypeWheelHub.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A corner of a car is reduced to what a wheel change touches: a carrier to lift, and a flange with its pilot that turns in it. Suspension and steering belong to the car's own declaration.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Every size and colour is an input with a published default. The flange ends at the carrier and the pilot at the flange, and rows of the draw compare them with the wheel's bore and seat.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The wheel service test weighs this owner's hub, turns its flange a quarter and finds the seat turned and the lift point still. None of it has run. Repair: read the test in the next CI run.

- satisfied: false
