# src/templates/nature/AutoMovieArchetypeFlower.ts#AutoMovieArchetypeFlower.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeFlower.part` delegates to `src/internal/templates/flower/declareFlowerPart.ts#declareFlowerPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Leaf counts are checked via `AutoMovieArchetypeDraw.limitCount` and leaf bearings and stem heights use symbolic `AutoMovieArchetypeMeasure` expressions with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions, draws and limits; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates stem bends and joints; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
