# src/models/vehicles/land/AutoMovieArchetypeWheelchair.ts#AutoMovieArchetypeWheelchair.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The declaration states two tubular side frames with a folding cross, a seat that falls to the rear, a sloped back, footplates on hangers, two spoked rear wheels and two casters, each with a swivel and a roll. Handrims turn with the wheels of a self-propelled chair. Wheel locks, swing-away footplates and lift-off armrests are optional joints. `runningGear` in `createWheelchairArchetype` rolls the two rear wheels only. The compiler has no running gear whose casters follow the way the chair goes, and no lock that holds a wheel's spin, so both are left to a performance. The repair is those two functions of the compiler, which the `@todo` there names.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Each model is one row of the maker's sheet with the ranges it prints, and `specimen` takes the author's own sizes. What no sheet prints is a dimension with a stated default in `WHEELCHAIR_REFERENCE`. The other places are sums of these. A lock lever's travel is no number: the compiler turns the lever until its shoe meets the tyre.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Cases measure the Ergo 3 chair at rest, locked, with footplates away and armrests off, an S-Ergo chair with its casters turned back and sideways, and a child's chair of stated sizes. They report a lever past its stop and a handrim larger than its wheel. Unit tests read the sheet's seat, width and mass and find no rim on the transport chair. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
