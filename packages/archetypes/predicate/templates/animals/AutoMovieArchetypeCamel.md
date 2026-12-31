# src/templates/animals/AutoMovieArchetypeCamel.ts#AutoMovieArchetypeCamel.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeCamel.part` delegates once to `src/internal/templates/fauna/animal-parts/declareCamelPart.ts#declareCamelPart`. Unknown `cohort` values return `unregisteredAnimalPart` for compiler reporting rather than throwing. Known cohorts (`CAMEL_SPECIES.cohorts[cohort]`) pass through `declareSpeciesPart` with `CAMEL_SPECIES.joints`, authored `massKg` (preserving `0` and symbolic expressions) over default `massKg: 450`, `material: "skin"`, `footMaterial: "skin"`, symbolic `hump` sphere fittings (`CAMEL_HUMPS` default, `ANIMAL_FLESH_DENSITY`), and optional pack frame (`declarePackFrameFitting`) and collar lead (`declareCollarFitting`). Helpers stay within `src/internal/templates/fauna/`, `@automovie/interface`, and public primitives/templates. Geometry, placement, fit, mass, motion, clearance, and findings belong to the compiler and geometry/physics engines.

- satisfied: true
