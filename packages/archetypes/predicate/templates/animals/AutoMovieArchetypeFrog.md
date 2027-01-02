# src/templates/animals/AutoMovieArchetypeFrog.ts#AutoMovieArchetypeFrog.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeFrog.part` delegates to `src/internal/templates/fauna/animal-parts/declareFrogPart.ts#declareFrogPart` and `src/internal/templates/fauna/jointed-legs/declareJointedBuildPart.ts#declareJointedBuildPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Segment differences, unit vectors, lateral offsets and mirrored limb placements are declared via symbolic `AutoMovieArchetypeMeasure` expressions with no local numeric solving or simulation. `@automovie/compiler` evaluates symbolic expressions and assemblies; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates jointed limb controls and ranges; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
