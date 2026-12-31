# src/templates/props/AutoMovieArchetypeAxillaryCrutch.ts#AutoMovieArchetypeAxillaryCrutch.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeAxillaryCrutch.part` delegates directly to `declareAxillaryCrutchPart` in `src/internal/templates/axillary-crutch/aid-parts/declareAxillaryCrutchPart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/axillary-crutch/`, composing `@automovie/interface`, public `AutoMovieArchetypePart`, `AutoMovieArchetypeContact` (via `aidContact`), `AutoMovieArchetypeSketch`, and public `AutoMovieArchetypeFrame` (via `declareTubularAid`).

`declareAxillaryCrutchPart` merges `reference`, `gripDiameter` (defaulting to `params.diameter`), and `publishedSize(AXILLARY_CRUTCH_BANDS.length)` via `ownSizes` (dropping `reference.mass` when sizes or `tubeWall` change). Using symbolic `MEASURE` AST expressions, it declares the rubber foot (`rubberFoot`), hollow aluminium shaft, front/back fork struts (`rodBetween`), bend spheres, upper rails, horizontal handgrip, and foam underarm pad dressed through `dressPieces` with `AID_DRESSES` and `AXILLARY_CRUTCH_DRESS`. Sites `grip` (`roundGrip`), `tip` (`foot.contact`), and rectangular `pad` expose contact frames. `declareTubularAid` wraps the base frame with authored draw bindings (`length`, `diameter`, `tubeWall`, `gripLength`, `gripHeight`, `splitHeight`, `railHeight`, `padWidth`, `padHeight`, `padDepth`, `gripDiameter`, `footHeight`) and linear constraints (`TUBE_BORE`, `AXILLARY_CRUTCH_FITS`, fork/pad/rail clearances).

Geometry, strut lengths, contact frames, mass allocation, and constraint findings are evaluated by the Model Compiler and geometry/physics engines; no local numeric solving, tolerances, hidden repairs, or stores exist. Front and back fork/rail pairs share one two-entry loop without redundant authoring expansion.

- satisfied: true
