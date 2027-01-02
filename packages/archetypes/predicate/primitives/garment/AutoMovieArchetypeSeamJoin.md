# src/primitives/garment/AutoMovieArchetypeSeamJoin.ts#AutoMovieArchetypeSeamJoin.join

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`AutoMovieArchetypeSeamJoin.join` delegates its declaration through `src/internal/primitives/garment-seam/joinPorts.ts#joinPorts`, the shared two-layer declaration helper paired with `AutoMovieArchetypeGarmentSeam.join`. The recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Authored inputs, expressions, bindings and references pass unchanged into the emitted primitive declaration; the source states no animation timing or paths, no local numeric solving, tolerances, random draws, hidden fallbacks or stores, and no physics simulation. `@automovie/compiler` compiles the declaration; `@automovie/geometry` evaluates shapes, frames, placement and clearance; `@automovie/kinematics` evaluates declared joints and ranges; `@automovie/physics` evaluates declared matter and contact metadata; Motions retains animation timing and paths.

- satisfied: true
