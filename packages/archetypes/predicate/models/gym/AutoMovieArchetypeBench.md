# src/models/gym/AutoMovieArchetypeBench.ts#AutoMovieArchetypeBench.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

`flat` is one pad on four legs, lain on whole or sat on at its front end. `adjustable` has a back pad and a seat pad on two axles over one base. The compiler turns each pad with its sites, up or down for the back and up for the seat, and lays the two supports again between their ends at every angle. The angles have no notches: a bench that locks only at 0, 15 or 30 degrees is set there by its user. An optional roller holds the shins when the head end is down. The case uses the pads, gap, height, feet, footprint, weight and angles that REP Fitness publishes for the AB-5200 2.0 bench. The seat pad is a plain box, where that bench narrows toward the front. No pad gives under a body.

- satisfied: false

The part that is missing: neither pad states how far it sinks under a load. The boxes are in `src/internal/load-models/declareAdjustableBench.ts` and `src/internal/load-models/declareBench.ts`. The repair is a measured squeeze of bench foam, for which no published test was found.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Every length, angle and weight of an adjustable bench is the author's own measure, and none is held to one product. The yoke under the axles is placed by the distance from an axle to its pad's inner corner, which the compiler measures. How far a lowered head end falls is a projection the compiler measures. Two rows in `src/internal/load-models/createAdjustableBench.ts` keep the pads off each other and off the base as they turn. They take a whole circle and not the stated travel, and a `@todo` marks them, because a declaration cannot yet say that parts stay clear. The flat bench holds its width, height and least length to the powerlifting rule in `src/internal/load-models/BENCH_BANDS.ts` and `createBenchArchetype.ts`, which refuses other real benches.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The unit tests keep four legs of the flat bench under its pad and put the seat at the front end of its top. For the adjustable bench they read both pads, the gap and the base at two sizes, follow the back's sites round its axle at five angles, and raise the seat without moving the back. They measure that the pads clear each other and the base at fifteen pairs of angles. They remove the seat's hinge and the roller, and see a gap too narrow and a decline too deep refused. The tests of the adjustable bench are written and not run.

- satisfied: false
