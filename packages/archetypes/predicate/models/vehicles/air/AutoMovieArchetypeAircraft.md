# src/models/vehicles/air/AutoMovieArchetypeAircraft.ts#AutoMovieArchetypeAircraft.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A high-wing light aircraft stands on three wheels. Its propeller, spinner included, is the only thing that turns. Wing flaps, rudder, wheels and doors are fixed or absent, and the cabin is a solid hull with nobody inside.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The wing's chord is the handbook's area over the span, stated as a law. The airframe's shape is a list of shares that the author must give, and only the propeller's size and clearance and the wheelbase are figures of the Cessna 172S written here.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The aircraft case checks the wing's chord against its area, the hub's height over the ground and the direction of the propeller's axis. A unit test reads length, span, height and mass and turns the propeller twenty times round. A wing without thickness is refused.

- satisfied: true
