# src/primitives/media/AutoMovieArchetypeFilling.ts#AutoMovieArchetypeFilling.part

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`AutoMovieArchetypeFilling.part` delegates its declaration through `src/internal/primitives/filling/declareFillingPart.ts#declareFillingPart`. The recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Authored room geometry, level, density, mass and repose inputs pass unchanged into the emitted `@automovie/interface` `fill` and channel declaration with no local solver, tolerances, random draws or physics simulation. `@automovie/compiler` compiles the declaration and evaluates symbolic measures; `@automovie/geometry` evaluates shapes, frames and room bounds; `@automovie/kinematics` evaluates declared channels and ranges; `@automovie/physics` evaluates declared fill metadata when requested; Motions retains animation timing and paths.

- satisfied: true
