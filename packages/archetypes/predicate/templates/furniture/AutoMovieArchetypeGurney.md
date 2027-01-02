# src/templates/furniture/AutoMovieArchetypeGurney.ts#AutoMovieArchetypeGurney.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeGurney.part` delegates to `src/internal/templates/gurney/declareGurneyPart.ts#declareGurneyPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Caster dimensions, chassis offsets and telescopic column radii are declared via symbolic `AutoMovieArchetypeMeasure` expressions with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions and assemblies; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates rail, lift and caster controls; `@automovie/physics` evaluates matter, contact, rolling bands and mass; Motions retains animation timing and paths.

- satisfied: true
