# src/templates/gym/AutoMovieArchetypeBalancePole.ts#AutoMovieArchetypeBalancePole.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym/gym-parts/declareBalancePolePart.ts#declareBalancePolePart`. That helper declares one `pole` body via `declareStandingBodies` with `leftGrip` and `rightGrip` span sites holding `turnX: { type: "open" }` and one `declareMirrorSymmetry` entry pairing them. When `drop` is absent it emits a `roundRod` oriented by `PART_FRAMES.Y_TO_POS_X_ROLL` with `dressOf(BALANCE_DRESSES.balancePole, "pole")`; when `drop` is supplied it emits a `path` solid with symbolic `MEASURE.times` end and bow points without drawing. The authored `length`, `grip`, `hand`, `diameter`, `drop`, `massKg`, `material` and `color` pass unchanged as literals or symbolic expressions with `{ type: "measured", kg: massKg }`; no curve sampling, sag solving, mass calculation or tolerance check runs locally. Its helper chain imports only `@automovie/interface`, public `AutoMovieArchetypePart` (via `declareStandingBodies`) and own helpers under `src/internal/templates/gym/`. `@automovie/compiler` and `@automovie/geometry` evaluate the rod or bowed path, bounds, sites and mirror symmetry.

- satisfied: true
