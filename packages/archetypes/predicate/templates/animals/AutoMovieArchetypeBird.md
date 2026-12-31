# src/templates/animals/AutoMovieArchetypeBird.ts#AutoMovieArchetypeBird.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeBird.part` delegates once to `src/internal/templates/fauna/animal-parts/declareBirdPart.ts#declareBirdPart`. It composes `AutoMovieArchetypePart`, `AutoMovieArchetypeBlock`, `AutoMovieArchetypeOutline`, `AutoMovieArchetypePlate`, `AutoMovieArchetypeTurned`, `declareLimbChainPart`, and `declareMirrorSymmetry` to declare the `ground` frame, `trunkBlock` (allocated `0.56` share), neck/head/bill, tail, articulated two-segment wings (`Shoulder`/`Wrist` using `stroke` and `tuck`), articulated legs (`Knee`/`Hock`/`Foot`), and sagittal mirror symmetry. Imports stay within `@automovie/interface`, public primitives, and `src/internal/templates/fauna/`. All dimensions use symbolic `scaled` and `sum` expressions; geometry, placement, fit, mass, motion, clearance, and findings belong to the compiler and geometry/physics engines.

- satisfied: true
