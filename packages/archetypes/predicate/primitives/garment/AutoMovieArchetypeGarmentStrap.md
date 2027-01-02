# src/primitives/garment/AutoMovieArchetypeGarmentStrap.ts#AutoMovieArchetypeGarmentStrap.strap

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`AutoMovieArchetypeGarmentStrap.strap` delegates its declaration through `src/internal/primitives/garment-piece/declareStrap.ts#declareStrap`, the shared two-layer declaration helper paired with `AutoMovieArchetypeGarmentPiece.strap`. The recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Authored inputs, expressions, bindings and references pass unchanged into the emitted primitive declaration; the source states no animation timing or paths, no local numeric solving, tolerances, random draws, hidden fallbacks or stores, and no physics simulation. `@automovie/compiler` compiles the declaration and evaluates symbolic expressions, draws, limits and garment cuts; `@automovie/geometry` evaluates shapes, frames, placement and clearance; `@automovie/kinematics` evaluates declared joints and ranges; `@automovie/physics` evaluates declared matter and contact metadata; Motions retains animation timing and paths.

- satisfied: true
