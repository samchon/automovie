# src/templates/animals/AutoMovieArchetypeCat.ts#AutoMovieArchetypeCat.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeCat.part` delegates once to `src/internal/templates/fauna/animal-parts/declareCatPart.ts#declareCatPart`, which calls `declareSpeciesPart` with `CAT_SPECIES.cohorts.adult`, `CAT_SPECIES.joints`, default `massKg: 4.5`, `material: "skin"`, `footMaterial: "skin"`, and authored `params`. The public file and helpers under `src/internal/templates/fauna/` import only `@automovie/interface`, public primitives, public templates, and fauna-local helpers without cycles or cross-builder private imports. Authored dimensions, build, colors, and symbolic measures pass unchanged; geometry, placement, fit, mass, motion, clearance, and findings are evaluated by the compiler and geometry/physics engines.

- satisfied: true
