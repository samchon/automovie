# src/templates/garments/AutoMovieArchetypeDress.ts#AutoMovieArchetypeDress.draft

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeDress.draft` delegates to `src/internal/templates/garment-compositions/AutoMovieArchetypeDress/garment-dress/declareDress.ts#declareDress`, composing `AutoMovieArchetypeSkirt.block` and `src/internal/templates/garments/AutoMovieArchetypeSkirt/garment-pattern/slantedBagPoints.ts#slantedBagPoints`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Mirrored pocket-bag points in `slantedBagPoints` now declare symbolic `shift` expressions evaluated by `@automovie/compiler` with no local coordinate negation or scaling. `@automovie/compiler` evaluates symbolic expressions and garment cuts; `@automovie/geometry` evaluates shapes, placement and fit; `@automovie/kinematics` evaluates closure controls; `@automovie/physics` evaluates declared fabric and contact metadata; Motions retains animation timing and paths.

- satisfied: true
