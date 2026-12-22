# src/templates/carrier/AutoMovieMotionHumanVehicleCabin.ts#AutoMovieMotionHumanVehicleCabin.drive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A seated ride, a grip on the wheel, a look at the mirror and a driven grip on the selector. `pilot` is the same private form with other names.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Sites, the primary hand, the lever's angle and four durations are given. The wheel's and the vehicle's own movement comes from the vehicle, not from this file.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case drives. The test beside the file checks that the primary grip lasts through the stroke and that a missing cabin is refused. A case has to ask for the hand on a turning wheel and the selector's angle at `recover`.

# src/templates/carrier/AutoMovieMotionHumanVehicleCabin.ts#AutoMovieMotionHumanVehicleCabin.pilot

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The seated form of `drive` with a yoke, an instrument and a throttle.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The throttle's angle is given in its hinge's coordinates, and every duration is given.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. The test beside the file asks of the yoke what it asks of the wheel. A case has to ask for the hand on a moving yoke and the throttle's angle at `recover`.
