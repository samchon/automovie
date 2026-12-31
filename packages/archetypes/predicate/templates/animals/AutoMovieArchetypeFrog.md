# src/templates/animals/AutoMovieArchetypeFrog.ts#AutoMovieArchetypeFrog.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeFrog.part` delegates once to `src/internal/templates/fauna/animal-parts/declareFrogPart.ts#declareFrogPart`. When `build` is provided it delegates to `src/internal/templates/fauna/jointed-legs/declareJointedBuildPart.ts#declareJointedBuildPart` over `{ ...FROG_BUILD, ...input.build }` and `{ ...FROG_COLORS, ...input.colors }`, emitting root-level `ellipsoid`/`strut`/`ring` leaves, `fixed`/`hinge`/`ball` joins, mirror pairs and `foot` sites using symbolic `AutoMovieArchetypeMeasure` expressions for non-axial unit vectors. Otherwise it composes `AutoMovieArchetypePart`, `AutoMovieArchetypeBlock`, `AutoMovieArchetypeTurned`, `declareLimbChainPart` and `declareMirrorSymmetry` to declare the `ground` frame, `trunk` (with `APPARATUS_DRESSES.cushionY` or authored `drawing`), head, three-segment hind legs, two-segment forelegs, floor foot sites and sagittal mirror symmetry using symbolic `scaled` and `sum` expressions. Authored dimensions, mass (including `massKg: 0`), material, colors and drawing pass unchanged; geometry, placement, fit, mass, motion, clearance and findings belong to the compiler and geometry/physics engines.

Unresolved path: `src/internal/templates/fauna/jointed-legs/declareJointedBuildPart.ts` normalizes vectors with host `Math.abs`; owner: Archetypes templates; repair: replace with symbolic declarations or public primitives and re-review.

- satisfied: false
