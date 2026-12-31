# src/templates/animals/AutoMovieArchetypeQuadrupedBody.ts#AutoMovieArchetypeQuadrupedBody.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeQuadrupedBody.part` delegates once to `src/internal/templates/fauna/animal-parts/declareAnyQuadrupedPart.ts#declareAnyQuadrupedPart`, which merges `params.body` over `HORSE_BODY` with `HORSE_COLORS` and passes `DOG_JOINTS`, authored `massKg`, `material` (default `"skin"`), and `footMaterial` (default `"hoof"`) into `declareSpeciesPart`. The public file and helpers under `src/internal/templates/fauna/` import only `@automovie/interface`, public primitives, public templates, and fauna-local helpers without cycles or cross-builder private imports. Proportions, dimensions, build overrides, materials, and symbolic `MEASURE` expressions pass unchanged; geometry, placement, fit, mass, motion, clearance, and findings belong to the compiler and geometry/physics engines.

- satisfied: true
