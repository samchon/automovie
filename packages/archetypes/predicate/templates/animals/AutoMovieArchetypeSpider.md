# src/templates/animals/AutoMovieArchetypeSpider.ts#AutoMovieArchetypeSpider.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeSpider.part` delegates once to `src/internal/templates/fauna/animal-parts/declareSpiderPart.ts#declareSpiderPart`. When `build` is provided it delegates to `src/internal/templates/fauna/jointed-legs/declareJointedBuildPart.ts#declareJointedBuildPart` over `{ ...SPIDER_BUILD, ...input.build }` and `{ ...SPIDER_COLORS, ...input.colors }`, keeping `abdomenJoint1` as a three-freedom `ball` join and emitting root-level leaves, mirror pairs and `foot` sites using symbolic `AutoMovieArchetypeMeasure` expressions. Otherwise it composes `AutoMovieArchetypePart`, `AutoMovieArchetypeTurned`, `declareLimbChainPart`, `walkingLegPairs` and `declareMirrorSymmetry` to declare the `ground` frame, `foreBody` cephalothorax, `abdomen` on the `abdomenJoint1` `ball` join (`axis: { x: -1, y: 0, z: 0 }`, `side: { x: 0, y: 1, z: 0 }`), four pairs of articulated walking legs, floor foot sites and sagittal mirror symmetry. Authored dimensions, mass (including `massKg: 0`), material, colors and drawing pass unchanged; geometry, placement, fit, mass, motion, clearance and findings belong to the compiler and geometry/physics engines.

Unresolved path: `src/internal/templates/fauna/jointed-legs/declareJointedBuildPart.ts` normalizes vectors with host `Math.abs`; owner: Archetypes templates; repair: replace with symbolic declarations or public primitives and re-review.

- satisfied: false
