# src/templates/animals/AutoMovieArchetypeInsect.ts#AutoMovieArchetypeInsect.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/fauna/animal-parts/declareInsectPart.ts#declareInsectPart`. When `build` is provided it delegates to `src/internal/templates/fauna/animal-parts/declareInsectBuildPart.ts#declareInsectBuildPart`, composing `declareJointedBuildPart` for bodies and legs with extruded wing blades (`left{blade}`, `right{blade}`) carried by `{side}{wing.id}` hinges at each pair's authored `root` and mirror symmetries. Otherwise it composes the default thorax/leg/wing-pair assembly. Geometry, Kinematics and Compiler evaluate shapes, joints, mass and findings.

The jointed-leg unit-vector fast path tests exact unit components rather than host `Math.abs`; `src/internal/templates/fauna/jointed-legs/declareJointedBuildPart.ts` has no host `Math` calls.

- satisfied: true
