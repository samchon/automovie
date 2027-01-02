# src/primitives/media/AutoMovieArchetypeBeam.ts#AutoMovieArchetypeBeam.part

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`AutoMovieArchetypeBeam.part` delegates its declaration through `src/internal/primitives/beam/declareBeamPart.ts#declareBeamPart`. The recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Authored geometry, stem metadata and weight inputs (`massKg` or `density`) pass unchanged into the emitted `@automovie/interface` beam declaration with no local solver, tolerances, random draws or physics simulation. `@automovie/compiler` compiles the declaration and evaluates symbolic measures; `@automovie/geometry` evaluates shapes, frames, placement and clearance; `@automovie/kinematics` evaluates declared joints and ranges; `@automovie/physics` evaluates declared beam stem and density metadata when requested; Motions retains animation timing and paths.

- satisfied: true
