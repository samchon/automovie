# src/templates/nature/AutoMovieArchetypeShrub.ts#AutoMovieArchetypeShrub.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeShrub.part` delegates to `src/internal/templates/shrub/declareShrubPart.ts#declareShrubPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Stem counts are bounded via `AutoMovieArchetypeDraw.limitCount` and radial stem bearings use symbolic `AutoMovieArchetypeMeasure` expressions with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions, draws and limits; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared bends and joints; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
