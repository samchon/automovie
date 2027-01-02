# src/templates/garments/AutoMovieArchetypeTrousers.ts#AutoMovieArchetypeTrousers.block

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeTrousers.block` delegates to `src/internal/templates/garments/AutoMovieArchetypeTrousers/garment-trousers/declareTrousers.ts#declareTrousers`, whose `src/internal/templates/garments/AutoMovieArchetypeTrousers/garment-pattern/slantedBagPoints.ts#slantedBagPoints` helper now declares mirrored pocket-bag points via symbolic `shift` expressions with no local coordinate negation or scaling. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. `@automovie/compiler` evaluates symbolic expressions and garment cuts; `@automovie/geometry` evaluates shapes, placement and fit; `@automovie/kinematics` evaluates closure controls; `@automovie/physics` evaluates declared fabric and contact metadata; Motions retains animation timing and paths.

- satisfied: true

# src/templates/garments/AutoMovieArchetypeTrousers.ts#AutoMovieArchetypeTrousers.draft

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeTrousers.draft` delegates to `src/internal/templates/garment-drafts/declareTrousersDraft.ts#declareTrousersDraft`, composing `AutoMovieArchetypeTrousersBlock.block` whose `src/internal/templates/garments/AutoMovieArchetypeTrousers/garment-pattern/slantedBagPoints.ts#slantedBagPoints` helper now declares mirrored pocket-bag points via symbolic `shift` expressions with no local coordinate negation or scaling. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. `@automovie/compiler` evaluates symbolic expressions and garment cuts; `@automovie/geometry` evaluates shapes, placement and fit; `@automovie/kinematics` evaluates closure controls; `@automovie/physics` evaluates declared fabric and contact metadata; Motions retains animation timing and paths.

- satisfied: true
