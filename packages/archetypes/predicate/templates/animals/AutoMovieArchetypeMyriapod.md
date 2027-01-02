# src/templates/animals/AutoMovieArchetypeMyriapod.ts#AutoMovieArchetypeMyriapod.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeMyriapod.part` delegates to `src/internal/templates/fauna/animal-parts/declareMyriapodPart.ts#declareMyriapodPart` and `src/internal/templates/fauna/animal-parts/declareMyriapodBuildPart.ts#declareMyriapodBuildPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Segment offsets, vector normalization and share weights are declared via symbolic `AutoMovieArchetypeMeasure` expressions with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions and assemblies; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates body and leg joints; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
