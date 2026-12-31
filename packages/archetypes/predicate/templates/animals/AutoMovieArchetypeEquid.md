# src/templates/animals/AutoMovieArchetypeEquid.ts#AutoMovieArchetypeEquid.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/equid/animal-parts/declareEquidPart.ts#declareEquidPart`, which composes `@automovie/interface`, public primitives, public `AutoMovieArchetypeQuadrupedBody` and owned helpers in `src/internal/templates/equid/` (including `declareQuadrupedPart.ts#declareQuadrupedPart`, which wraps fitting and joint-frame draws directly through a local `mountDrawn` helper calling `AutoMovieArchetypePart.assemble`, `AutoMovieArchetypePart.use` and `forwarded`). Authored height, girth, mass, body proportions, joint limits, colors, tack and attachments become bone-tree, joint, symmetry, group, material, mount and site declarations. Dependent sizes are emitted as symbolic interface expressions and invalid or missing values pass forward; no placement, fit, clearance, mass split, gait or contact is solved locally. The Compiler, Geometry and Kinematics owners evaluate the skeleton, shapes, mass, tack placement and findings.

- satisfied: true
