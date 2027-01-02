# src/templates/animals/AutoMovieArchetypeSquid.ts#AutoMovieArchetypeSquid.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeSquid.part` delegates to `src/internal/templates/aquatic/animal-parts/declareSquidPart.ts#declareSquidPart` and `src/internal/templates/aquatic/animal-parts/declareSquidBuildPart.ts#declareSquidBuildPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Fin spans, radial arm angles, link fractions and segment shares are declared via symbolic `AutoMovieArchetypeMeasure` expressions with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions and assemblies; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates arm and tentacle joints; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
