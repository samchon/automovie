# src/templates/animals/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeQuadruped.part` delegates once to `src/internal/templates/fauna/animal-parts/declareQuadrupedDispatchPart.ts#declareQuadrupedDispatchPart`, which switches on `params.kind` to each species template (`AutoMovieArchetypeHorse`, `Pony`, `Donkey`, `Mule`, `Dog`, `Cat`, `Ox`, `Camel`, `Deer`) and forwards `params` unchanged. Unknown kinds return `unregisteredAnimalPart("quadruped", "kind", kind, QUADRUPED_KINDS)` for compiler reporting rather than throwing. Imports stay within `@automovie/interface`, public templates, and `src/internal/templates/fauna/` (using fauna-local support shims for `Horse` and `Pony`). Geometry, placement, fit, mass, motion, clearance, and findings belong to the compiler and geometry/physics engines.

- satisfied: true
