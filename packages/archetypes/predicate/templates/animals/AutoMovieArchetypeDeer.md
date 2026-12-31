# src/templates/animals/AutoMovieArchetypeDeer.ts#AutoMovieArchetypeDeer.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeDeer.part` delegates once to `src/internal/templates/fauna/animal-parts/declareDeerPart.ts#declareDeerPart`. Unknown `cohort` values return `unregisteredAnimalPart` for compiler reporting rather than throwing. Known cohorts (`DEER_SPECIES.cohorts[cohort]`) pass through `declareSpeciesPart` with `DEER_SPECIES.joints`, authored `massKg` (preserving `0` and symbolic expressions) over cohort `bareMass`, `material: "skin"`, `footMaterial: "hoof"`, optional `declareAntlers` fitting (omitted when `antlers` is false, default true only for `"boso-adult-male"`), and optional `declareCollarFitting` when `lead` is provided. Helpers stay within `src/internal/templates/fauna/`, `@automovie/interface`, and public primitives/templates. Geometry, placement, fit, mass, motion, clearance, and findings belong to the compiler and geometry/physics engines.

- satisfied: true
