# src/templates/vehicles/AutoMovieArchetypeLugWrench.ts#AutoMovieArchetypeLugWrench.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeLugWrench.part` delegates once (no parameter initializer) to `src/internal/templates/lugWrench/declareLugWrenchPart.ts#declareLugWrenchPart`, which composes only `@automovie/interface` types and public primitives `AutoMovieArchetypePart`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeMatter` and `AutoMovieArchetypeMeasure`, with `LUG_WRENCH_DATA` supplying the stock colors and reference dimensions. Zero imports from `models/`, `internal/part-templates/` or the former `transport/part-templates/wheel-service/heldWrench.ts` helper, which has been removed.

The builder declares the socket wall/back, extension and bar as steel leaves, publishes `base`, `drive` and `grip` ports and sites, forwards `drawings` by member, and passes `totalKg` from the authored or reference mass. All geometry, fit and mass evaluation belongs to the compiler and engines.

- satisfied: true
