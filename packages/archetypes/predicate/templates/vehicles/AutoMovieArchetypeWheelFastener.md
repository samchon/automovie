# src/templates/vehicles/AutoMovieArchetypeWheelFastener.ts#AutoMovieArchetypeWheelFastener.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeWheelFastener.part` delegates to `src/internal/templates/transport/part-templates/wheel-service/declareServiceFastenerPart.ts#declareServiceFastenerPart`, rewritten directly onto public primitives `AutoMovieArchetypePart`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeContact` and `AutoMovieArchetypeMatter` with no legacy wrappers, zero runtime cycles, and zero imports from `models/` or `internal/part-templates/`. Exposes `mount`/`drive` ports and sites, endless `turn` hinge control, hex-head tube geometry and `totalKg`. All geometry, mass and findings belong to the compiler and engines.

- satisfied: true
