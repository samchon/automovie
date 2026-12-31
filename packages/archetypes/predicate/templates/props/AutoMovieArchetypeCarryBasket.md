# src/templates/props/AutoMovieArchetypeCarryBasket.ts#AutoMovieArchetypeCarryBasket.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates to `src/internal/templates/carry-basket/container-parts/declareCarryBasketPart.ts#declareCarryBasketPart`, passing `params` and `REFERENCE`. The public template and its reachable helper closure under `src/internal/templates/carry-basket/` import only `@automovie/interface`, public primitives (`AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeSketch`), public template `AutoMovieArchetypeShell`, and own helpers. `declareCarryBasketPart` merges the selected `BASKET_MODELS` entry with `reference` through `ownSizes`, declares the basket body with `openBoxPieces` (using the authored `MESH` density estimate for `steel` walls), mounts a hinged `barHandle` bail handle (`fold` hinge with range `[0, params.fold ?? FOLD]`), attaches `dressPieces` rounded/contoured detail styles, and exposes `boxSites` plus `grip` through `declareObjectPart`. Symbolic expressions use `scaled` and `sum` over `AutoMovieArchetypeMeasure`; no local geometry, placement, fit, mass, or clearance calculation occurs. Geometry, mass allocation, hinge motion, detail meshing, and findings are evaluated by the compiler, geometry, kinematics, and physics owners.

- satisfied: true
