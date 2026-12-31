# src/templates/gym/AutoMovieArchetypeWeightPlate.ts#AutoMovieArchetypeWeightPlate.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym-apparatus/gym-parts/declareWeightPlatePart.ts#declareWeightPlatePart`, which uses `@automovie/interface`, `AutoMovieArchetypePart.assemble`/`use`, public `AutoMovieArchetypeSleeve` types (via `sleeveFit`) and owned helpers under `src/internal/templates/gym-apparatus/`. Without `openings`, it returns `buildPlate(input)` directly; with `openings`, it binds authored dimensions into an `IAutoMovieModelDraw` (`family: "weightPlate"`, `unseeded: "midpoint"`, symbolic `rimMiddle`, `half`, `mouthX`, `mouthY` and `halfChord` laws) and wraps `buildPlate` directly via `AutoMovieArchetypePart.assemble`, `AutoMovieArchetypePart.use` and `forwarded("drawn", plate)`. No bore fit math, evaluation or repair runs locally; Geometry and Compiler evaluate the shape, laws, bore fitting, mass and findings.

- satisfied: true
