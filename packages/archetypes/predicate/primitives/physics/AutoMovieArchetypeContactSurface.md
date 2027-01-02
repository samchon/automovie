# src/primitives/physics/AutoMovieArchetypeContactSurface.ts#AutoMovieArchetypeContactSurface.of

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`AutoMovieArchetypeContactSurface.of` delegates its declaration through `src/internal/primitives/contact/declareContactOf.ts#declareContactOf`, the shared two-layer declaration helper paired with `AutoMovieArchetypeContact.of`. The recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Authored inputs, expressions, bindings and references pass unchanged into the emitted primitive declaration; the source states no animation timing or paths, no local numeric solving, tolerances, random draws, hidden fallbacks or stores, and no physics simulation. `@automovie/compiler` compiles the declaration; `@automovie/geometry` evaluates frames and surface placement; `@automovie/kinematics` evaluates declared joints and ranges; `@automovie/physics` evaluates declared contact metadata; Motions retains animation timing and paths.

- satisfied: true
