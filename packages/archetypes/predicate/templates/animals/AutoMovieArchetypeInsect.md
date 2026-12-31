# src/templates/animals/AutoMovieArchetypeInsect.ts#AutoMovieArchetypeInsect.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/fauna/animal-parts/declareInsectPart.ts#declareInsectPart`. When `build` is provided it delegates to `src/internal/templates/fauna/animal-parts/declareInsectBuildPart.ts#declareInsectBuildPart`, composing `declareJointedBuildPart` for bodies and legs with extruded wing blades (`left{blade}`, `right{blade}`) carried by `{side}{wing.id}` hinges at each pair's authored `root` and mirror symmetries. Otherwise it composes the default thorax/leg/wing-pair assembly. Geometry, Kinematics and Compiler evaluate shapes, joints, mass and findings.

Unresolved path: `src/internal/templates/fauna/jointed-legs/declareJointedBuildPart.ts` normalizes vectors with host `Math.abs`; owner: Archetypes templates; repair: replace with symbolic declarations or public primitives and re-review.

- satisfied: false
