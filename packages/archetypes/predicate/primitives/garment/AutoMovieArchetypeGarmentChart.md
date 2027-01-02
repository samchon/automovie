# src/primitives/garment/AutoMovieArchetypeGarmentChart.ts#AutoMovieArchetypeGarmentChart.panel

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`AutoMovieArchetypeGarmentChart.panel` delegates its declaration through `src/internal/primitives/garment-piece/declarePanel.ts#declarePanel`, the shared two-layer declaration helper paired with `AutoMovieArchetypeGarmentPiece.panel`. The recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Authored inputs, expressions, bindings and references pass unchanged into the emitted primitive declaration; the source states no animation timing or paths, no local numeric solving, tolerances, random draws, hidden fallbacks or stores, and no physics simulation. `@automovie/compiler` compiles the declaration and evaluates symbolic expressions, draws, limits, choices and garment cuts; `@automovie/geometry` evaluates shapes, local frames, placement, fit and clearance; `@automovie/kinematics` evaluates declared joints, couplings and ranges; `@automovie/physics` evaluates declared matter, contact and mass metadata; Motions retains animation timing and paths.

- satisfied: true
