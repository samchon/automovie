# src/templates/animals/AutoMovieArchetypeQuadrupedEquipment.ts#AutoMovieArchetypeQuadrupedEquipment.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeQuadrupedEquipment.part` delegates once to `src/internal/templates/fauna/animal-parts/declareQuadrupedEquipmentPart.ts#declareQuadrupedEquipmentPart`. It conditionally declares the `yoke` mount (round `beam` rod, `declareOpenHook` hitch, and `hitch` site) when `input.yoke` is provided, and the `pack` frame (defaulting only when both `yoke` and `pack` are omitted) with rails, pads, load hook sites, and mirror symmetry via `declareMirrorSymmetry`, composing through `declareStandingBodies` and `AutoMovieArchetypePart`. Imports stay within `@automovie/interface`, public primitives, and `src/internal/templates/fauna/`. Authored dimensions, masses, material, and symbolic `MEASURE` expressions pass unchanged; geometry, placement, fit, mass, clearance, and findings belong to the compiler and geometry/physics engines.

- satisfied: true


# src/templates/animals/AutoMovieArchetypeQuadrupedEquipment.ts#AutoMovieArchetypeQuadrupedEquipment.attach

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`attach` delegates once to `src/internal/templates/animal-mounts/attachQuadrupedEquipment.ts#attachQuadrupedEquipment`, which composes `AutoMovieArchetypePart.use`, `AutoMovieArchetypePart.attach`, `AutoMovieArchetypeLocalFrame.turns` and `AutoMovieArchetypeAnimalTack.equipment`. It passes the authored wearer reference, site id (default `"saddle"`), frame, clearance parts (default `["trunk"]`), outward approach direction (default `[0, 1, 0]`), gap (default `0.002`) and optional location unchanged into the public mount declaration without local solving or clearance checks. Placement and clearance settling belong to Compiler, Geometry and Physics.

- satisfied: true
