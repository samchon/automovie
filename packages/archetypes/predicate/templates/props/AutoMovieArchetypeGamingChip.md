# src/templates/props/AutoMovieArchetypeGamingChip.ts#AutoMovieArchetypeGamingChip.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeGamingChip.part` delegates directly to `declareGamingChipPart` in `src/internal/templates/gaming-chip/table-prop-parts/declareGamingChipPart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/gaming-chip/`, composing `@automovie/interface` and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch`.

`declareGamingChipPart` resolves `diameter`, `thickness`, and `kg` via `ownSizes` (keeping `reference.mass` only when unchanged) and emits one plastic cylinder `chip` (`kgPerM3: FILLED`) dressed via `dressPieces`/`GAMING_CHIP_DRESS`. It exposes port `top` at `[0, thickness, 0]` and tabletop stacking sites via `stackSites` and `bodyGrip` (`grip`, `rest`, `top`).

The Model Compiler and geometry/physics engines evaluate cylinder geometry, high-detail dressing, mass allocation, and port/site frames; no local solving, tolerances, hidden repairs, or stores occur.

- satisfied: true
