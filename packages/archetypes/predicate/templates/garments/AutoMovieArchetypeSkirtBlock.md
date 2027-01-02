# src/templates/garments/AutoMovieArchetypeSkirtBlock.ts#AutoMovieArchetypeSkirtBlock.block

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeSkirtBlock.block` delegates to `src/internal/templates/garments/AutoMovieArchetypeSkirt/garment-skirt/declareSkirt.ts#declareSkirt`, the shared two-layer declaration helper paired with `AutoMovieArchetypeSkirt.block`, whose `src/internal/templates/garments/AutoMovieArchetypeSkirt/garment-pattern/slantedBagPoints.ts#slantedBagPoints` helper now declares mirrored pocket-bag points via symbolic `shift` expressions with no local coordinate negation or scaling. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. `@automovie/compiler` evaluates symbolic expressions and garment cuts; `@automovie/geometry` evaluates shapes, placement and fit; `@automovie/kinematics` evaluates closure controls; `@automovie/physics` evaluates declared fabric and contact metadata; Motions retains animation timing and paths.

- satisfied: true
