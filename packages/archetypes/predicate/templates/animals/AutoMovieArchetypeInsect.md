# src/templates/animals/AutoMovieArchetypeInsect.ts#AutoMovieArchetypeInsect.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeInsect.part` delegates to `src/internal/templates/fauna/animal-parts/declareInsectPart.ts#declareInsectPart`, `src/internal/templates/fauna/animal-parts/declareInsectBuildPart.ts#declareInsectBuildPart` and `src/internal/templates/fauna/jointed-legs/declareJointedBuildPart.ts#declareJointedBuildPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Wing/root offsets, segment differences, unit vectors and mirrored leg placements use symbolic `AutoMovieArchetypeMeasure` expressions with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions and assemblies; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates wing and jointed-leg controls; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
