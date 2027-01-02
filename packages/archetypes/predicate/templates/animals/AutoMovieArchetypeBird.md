# src/templates/animals/AutoMovieArchetypeBird.ts#AutoMovieArchetypeBird.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeBird.part` delegates to `src/internal/templates/fauna/animal-parts/declareBirdPart.ts#declareBirdPart` and `src/internal/templates/fauna/animal-parts/declareBirdBuildPart.ts#declareBirdBuildPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Build proportions, wing/tail fractions and port coordinates are declared via symbolic `AutoMovieArchetypeMeasure` expressions with no local numeric solving or simulation. `@automovie/compiler` evaluates symbolic expressions and assemblies; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared wing, neck and leg joints; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
