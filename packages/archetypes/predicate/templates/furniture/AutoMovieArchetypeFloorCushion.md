# src/templates/furniture/AutoMovieArchetypeFloorCushion.ts#AutoMovieArchetypeFloorCushion.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeFloorCushion.part` delegates to `src/internal/templates/floor-cushion/declareFloorCushionPart.ts#declareFloorCushionPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Authored cushion geometry, sink range and optional `@automovie/interface` `squeeze` yield metadata pass unchanged into the emitted assembly with no local solving or simulation. `@automovie/compiler` compiles the declaration; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared sink slides; `@automovie/physics` evaluates matter, contact, mass and optional squeeze yield metadata when requested; Motions retains animation timing and paths.

- satisfied: true
