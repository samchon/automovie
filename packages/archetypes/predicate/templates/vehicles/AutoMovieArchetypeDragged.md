# src/templates/vehicles/AutoMovieArchetypeDragged.ts#AutoMovieArchetypeDragged.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeDragged.part` delegates once (no parameter initializer) to `src/internal/templates/dragged/declareDraggedPart.ts#declareDraggedPart`, composing only `@automovie/interface` types and public primitives `AutoMovieArchetypePart`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeContact` and `AutoMovieArchetypeMatter`. Zero imports from `models/`, `internal/part-templates/` or other builders.

It restores all four kinds (`plough`, `harrow` with configurable `bars × each` tine grid, `log`, `sledge`), `LIMITS`, `CONSTRAINTS`, `COLORS`, `UNITS`, `REFERENCE`, `coupling`/`leftGrip`/`rightGrip`/`share`/`inside` sites, `mirrorSides` symmetry on `plough`, `uses.drawn` (`{ draw, bindings }`) and `totalKg`. All geometry, mass, constraints, limits and findings belong to the compiler and engines.

- satisfied: true
