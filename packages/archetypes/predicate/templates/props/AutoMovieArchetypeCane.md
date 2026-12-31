# src/templates/props/AutoMovieArchetypeCane.ts#AutoMovieArchetypeCane.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeCane.part` delegates directly to `declareCanePart` in `src/internal/templates/cane/aid-parts/declareCanePart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/cane/`, composing `@automovie/interface`, public `AutoMovieArchetypePart`, `AutoMovieArchetypeContact` (via `aidContact`), `AutoMovieArchetypeSketch`, and public `AutoMovieArchetypeFrame` (via `declareTubularAid`).

`declareCanePart` combines `reference` with `publishedSize(CANE_BANDS.height)` and `publishedSize(CANE_BANDS.diameter)` through `ownSizes` (dropping `reference.mass` when sizes, `tubeWall`, or `handle` change). It builds the rubber foot (`rubberFoot`), hollow aluminium shaft (`rodPiece` with symbolic bore `tube - tubeWall`), and either a stock plastic rod handle or the caller-supplied `params.handle` slot component via `aidHandle`, binding `handleDiameter`/`handleLength` only for the stock handle. `declareTubularAid` wraps the base frame with `cane` draw bindings (`height`, `footHeight`, `diameter`, `tubeWall`, `socketHeight`, plus stock handle bindings when used) and linear constraints (`TUBE_BORE`, socket clearance, and stock handle clearances when no custom `handle` is passed). When a custom `handle` slot is passed, `AutoMovieArchetypeFrame.part` mounts it onto `handleSocket` with capability demand `{ mount: "base", sites: { grip: {} } }`.

Geometry, fit constraints, mass allocation, and site frames are evaluated by the Model Compiler and geometry/physics engines; no local calculation, tolerance, hidden repair, or store runs here. Stock handle bindings and constraints are omitted when a caller supplies `params.handle`.

- satisfied: true
