# src/templates/sport/equipment/AutoMovieArchetypeVaultingPole.ts#AutoMovieArchetypeVaultingPole.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-equipment/declareVaultingPolePart.ts#declareVaultingPolePart`. The helper imports only `@automovie/interface`, public primitives (`AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeUnits`), and its own internal helpers (`SPORT_DRAWINGS.ts#SPORT_DRAWINGS`, `SPORT_FRAMES.ts#SPORT_FRAMES`). It declares one round composite tube leaf with default `gripSleeve` turned finish, `tip`, `topGrip`, `lowerGrip` and `shaftGrip` sites (without exporting `base` as a site), and a free-bend chain (`bend`) directly or gated behind a counted `link` group (`least: 1`) when `links` is authored. Authored series, dimensions, bend (`shortest`, `turn`, `longest`, `halvings`), link count, colours, mass and custom drawing pass unchanged without rounding, clamping, throwing, local random draws, tolerances or stores. The compiler and geometry/physics owners evaluate tube geometry, finish, free-bend articulation, mass allocation, contact sites and invalid-count findings.

- satisfied: true
