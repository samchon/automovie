# src/templates/props/AutoMovieArchetypeChoppingBlock.ts#AutoMovieArchetypeChoppingBlock.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeChoppingBlock.part` delegates directly to `declareChoppingBlockPart` in `src/internal/templates/chopping-block/table-prop-parts/declareChoppingBlockPart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/chopping-block/`, composing `@automovie/interface` and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch`.

`declareChoppingBlockPart` passes `radius`, `height`, and `kg` through `ownSizes` (keeping `reference.mass` only when both sizes match reference) and emits one vertical wooden cylinder `round` (`rodPiece`) with pine density (`MATERIAL_DENSITIES.pine`), sawn wood roughness (`SURFACE_ROUGHNESS.sawnWood`), authored or default `CHOPPING_BLOCK_COLORS.wood`, and `CHOPPING_BLOCK_DRESS` high-detail drawing via `dressPieces`. It publishes port `top` and circular site `top` at `[0, height, 0]` through `declareObjectPart`.

Geometry, drawing detail, mass allocation, and port/site frames are evaluated by the Model Compiler and geometry/physics engines; no local calculations, tolerances, hidden repairs, or stores exist in this template.

- satisfied: true
