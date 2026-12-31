# src/templates/animals/AutoMovieArchetypeMyriapod.ts#AutoMovieArchetypeMyriapod.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/fauna/animal-parts/declareMyriapodPart.ts#declareMyriapodPart`. When `build` is provided it delegates to `src/internal/templates/fauna/animal-parts/declareMyriapodBuildPart.ts#declareMyriapodBuildPart`, composing `body1`..`body{segments}` struts, `segment2`..`segment{segments}` hinges, feelers, `leftLeg{r}Bone{b}` / `rightLeg{r}Bone{b}` ball-jointed limbs with `foot` sites, sagittal mirror symmetry and `draw.limits.mass` (`"The animal weighs something."`) with verbatim `totalKg` (including `0`). Otherwise it composes the keyed repeated-segment assembly. Geometry, Kinematics and Compiler evaluate placement, joints, mass and findings.

Unit axes use symbolic `AutoMovieArchetypeMeasure.sqrt`/`ratio`, and segment mass shares divide by the stated segment count; `src/internal/templates/fauna/animal-parts/declareMyriapodBuildPart.ts` has no host `Math` calls.

- satisfied: true
