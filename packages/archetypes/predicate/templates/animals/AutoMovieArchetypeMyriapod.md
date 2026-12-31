# src/templates/animals/AutoMovieArchetypeMyriapod.ts#AutoMovieArchetypeMyriapod.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/fauna/animal-parts/declareMyriapodPart.ts#declareMyriapodPart`. When `build` is provided it delegates to `src/internal/templates/fauna/animal-parts/declareMyriapodBuildPart.ts#declareMyriapodBuildPart`, composing `body1`..`body{segments}` struts, `segment2`..`segment{segments}` hinges, feelers, `leftLeg{r}Bone{b}` / `rightLeg{r}Bone{b}` ball-jointed limbs with `foot` sites, sagittal mirror symmetry and `draw.limits.mass` (`"The animal weighs something."`) with verbatim `totalKg` (including `0`). Otherwise it composes the keyed repeated-segment assembly. Geometry, Kinematics and Compiler evaluate placement, joints, mass and findings.

Unresolved path: `src/internal/templates/fauna/animal-parts/declareMyriapodBuildPart.ts:36-37,186` normalizes vectors and allocates mass share with host `Math` methods; owner: Archetypes templates; repair: replace with symbolic declarations or public primitives and re-review.

- satisfied: false
