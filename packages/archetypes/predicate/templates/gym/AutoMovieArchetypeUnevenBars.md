# src/templates/gym/AutoMovieArchetypeUnevenBars.ts#AutoMovieArchetypeUnevenBars.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym-apparatus/gym-parts/declareUnevenBarsPart.ts#declareUnevenBarsPart`, composing `@automovie/interface`, `AutoMovieArchetypePart.assemble`/`use` and owned helpers in `src/internal/templates/gym-apparatus/`. It binds authored heights, diameter, diagonal, sag, frame measures, mass, material and colors into an `IAutoMovieModelDraw` (`family: "unevenBars"`, `unseeded: "midpoint"`, symbolic `slant`, `step` and `apart` laws) and wraps `build(...)` directly via `AutoMovieArchetypePart.assemble`, `AutoMovieArchetypePart.use` and `forwarded("drawn", built)`. All measures remain symbolic or literal declaration values and no line solver, clearance check or validation runs here. Geometry, Physics and Compiler evaluate the assembly, laws, lines, mass and findings.

- satisfied: true
