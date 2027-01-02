# src/templates/nature/AutoMovieArchetypeGrass.ts#AutoMovieArchetypeGrass.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeGrass.part` delegates to `src/internal/templates/grass/declareGrassPart.ts#declareGrassPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Blade and culm counts are bounded via `AutoMovieArchetypeDraw.limitCount` and bearings use symbolic `AutoMovieArchetypeMeasure` expressions with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions, draws and limits; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared bends and joints; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
