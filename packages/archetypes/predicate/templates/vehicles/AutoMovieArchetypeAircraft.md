# src/templates/vehicles/AutoMovieArchetypeAircraft.ts#AutoMovieArchetypeAircraft.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeAircraft.part` delegates once (no parameter initializer) to `src/internal/templates/aircraft/declareAircraftPart.ts#declareAircraftPart`, composing only `@automovie/interface` types and public primitives `AutoMovieArchetypePart`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeCoupling`, `AutoMovieArchetypeMatter` and `AutoMovieArchetypeBandRoll`. All helpers and constants live in `src/internal/templates/aircraft/{types,aircraftConstants,declareAircraftPart}.ts` with zero imports from `models/`, `internal/part-templates/` or other builders.

It restores all 36 dimensions (5 drawn + `chord` + 30 `FormDimension`, accepted both at top level and under `form`), `sizes` (`"published" | "specimen"`), Cessna 172S `BANDS`, deep-merged `BUILD`, all 9 `COLORS`, `UNITS`, `REFERENCE`, all 18 sites, ports and rolling bands (`interval` without type casts), 23 controls, follower `cam` couplings, door release `hold` couplings, `mirrorSides`, and `uses.drawn` (`{ draw, bindings }`). All geometry, placement, mass, band, coupling and findings evaluation belongs to the compiler and geometry/physics engines.

- satisfied: true
