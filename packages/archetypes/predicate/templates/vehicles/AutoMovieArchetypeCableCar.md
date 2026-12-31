# src/templates/vehicles/AutoMovieArchetypeCableCar.ts#AutoMovieArchetypeCableCar.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeCableCar.part` delegates once (no parameter initializer) to `src/internal/templates/cableCar/declareCableCarPart.ts#declareCableCarPart`, composing only `@automovie/interface` types and public primitives `AutoMovieArchetypePart`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeCoupling` and `AutoMovieArchetypeMatter`. Zero imports from `models/`, `internal/part-templates/` or other builders.

It restores grip, hanger bar and swinging `hanger` hinge (`[-swing, swing]`), roof/deck/four corner posts/walls/panes/opposing benches, coupled `frontDoor`/`rearDoor` sliding leaves (`rearDoorFollows`), `inside`/`frontSeat`/`rearSeat` sites, `frontDoorMark`/`rearDoorMark` ports, `mirrorSides` across `z`, `BUILD`, `COLORS`, `UNITS`, `REFERENCE` and `totalKg`. All geometry, mass, coupling and findings evaluation belongs to the compiler and engines.

- satisfied: true
