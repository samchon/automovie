# src/models/vehicles/land/AutoMovieArchetypeWheelchair.ts#AutoMovieArchetypeWheelchair.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Seat, sloped back, footplates and armrests stand on two spinning rear wheels and two fixed casters, with a differential running gear. Handrims exist only on the self-propelled chair. Wheel locks, swing-away footplates and lift-off armrests are optional joints, and a set lock does not stop the wheel's own spin.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Each model is one row of the maker's sheet with the ranges it prints. A lock lever's travel is not a number here: the compiler turns the lever until its shoe meets the tyre.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Cases measure the Ergo 3 chair at rest, locked, with footplates away and armrests off, and refuse a lever past its stop. Unit tests read the sheet's seat, width and mass and find no rim on the transport chair.

- satisfied: true
