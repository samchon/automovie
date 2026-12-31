# src/templates/animals/AutoMovieArchetypeOx.ts#AutoMovieArchetypeOx.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeOx.part` delegates once to `src/internal/templates/fauna/animal-parts/declareOxPart.ts#declareOxPart`, which composes `OX_SPECIES.cohorts["kathani-working-bullock"]`, `buildQuadrupedBodyProfile` over `OX_PROFILE` and `rig` (`OX_LIMB_SEGMENTS` default), `OX_SPECIES.joints`, `material: "skin"`, and `footMaterial: "hoof"` through `declareSpeciesPart`. It declares scaled ears (`OX_EARS`), optional horns (`OX_HORNS`, omitted when polled), poll and hind sites, and optional yoke, pack, and collar lead fittings (`declareYokeFitting`, `declarePackFrameFitting`, `declareCollarFitting`). Helpers remain within `src/internal/templates/fauna/`, `@automovie/interface`, and public primitives/templates. Authored `massKg` (preserving `0` and symbolic expressions) and all other inputs and symbolic `MEASURE` expressions pass unchanged into `declareSpeciesPart`; geometry, placement, fit, mass, motion, clearance, and findings belong to the compiler and geometry/physics engines.

- satisfied: true
