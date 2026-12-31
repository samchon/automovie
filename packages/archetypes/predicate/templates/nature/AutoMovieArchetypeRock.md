# src/templates/nature/AutoMovieArchetypeRock.ts#AutoMovieArchetypeRock.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/rock/declareRockPart.ts#declareRockPart`. The public file imports only `@automovie/interface` and its own helper; the helper imports only interface types and public `AutoMovieArchetypeBlock`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeStone` and `AutoMovieArchetypeTurned`. It selects the authored kind and form and emits a ball, seeded stone, box slab or round turned body leaf on a base frame, attaching grip, top and side contacts through `Contact` and optional projections. Diameter, height, breadth, density and projection directions pass unchanged as authored values or symbolic `Measure` expressions; Geometry builds the solid, projections and mass while the compiler resolves values and reports invalid dimensions.

- satisfied: true
