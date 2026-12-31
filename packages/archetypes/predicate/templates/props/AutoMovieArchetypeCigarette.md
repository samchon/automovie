# src/templates/props/AutoMovieArchetypeCigarette.ts#AutoMovieArchetypeCigarette.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeCigarette.part` delegates directly to `declareCigarettePart` in `src/internal/templates/cigarette/table-prop-parts/declareCigarettePart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/cigarette/`, composing `@automovie/interface` and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch`.

`declareCigarettePart` resolves `length`, `diameter`, `filter`, and `kg` via `ownSizes` (keeping `reference.mass` only when sizes are unchanged) and merges `CIGARETTE_COLORS` with `params.colors`. Using symbolic `MEASURE` expressions (`radius`, `paper = length - filter`, `held = (params.pinch ?? PINCH) * paper`), it emits two horizontal paper cylinders along `+Z` (`filter` and `paper`) with density `LOOSE`, `OBJECT_TURNS.Y_TO_POS_Z` orientation, and turned rim high-detail profiles (`FILTER_DRAWING`, `PAPER_DRAWING`). Sites expose `grip` (`bodyGrip`), `mouth` (at `z = 0`), and `flame` (at `z = length`).

Geometry, high-detail turned profiles, mass allocation, and site frames are evaluated by the Model Compiler and geometry/physics engines; no local solving, tolerances, hidden repairs, or stores occur.

- satisfied: true
