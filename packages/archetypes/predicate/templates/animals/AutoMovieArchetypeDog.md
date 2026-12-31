# src/templates/animals/AutoMovieArchetypeDog.ts#AutoMovieArchetypeDog.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeDog.part` delegates once to `src/internal/templates/fauna/animal-parts/declareDogPart.ts#declareDogPart`. Unknown `cohort` values are returned via `unregisteredAnimalPart` for compiler reporting rather than throwing. Known cohorts (`DOG_SPECIES.cohorts[cohort]`) pass through `declareSpeciesPart` with `DOG_SPECIES.joints`, authored `massKg` (preserving `0` and symbolic expressions) over default `massKg: 22`, symbolic ear root laws (`bearing`, `rootSide`, `rootHeight` via `inclination` and `projection`) scaled from `DOG_BODY_MEASURES[cohort]`, and optional collar fitting via `declareCollarFitting` when `collar` is provided. Helpers remain within `src/internal/templates/fauna/`, `@automovie/interface`, and public primitives/templates. Geometry, placement, fit, mass, motion, clearance, and findings belong to the compiler and geometry/physics engines.

- satisfied: true
