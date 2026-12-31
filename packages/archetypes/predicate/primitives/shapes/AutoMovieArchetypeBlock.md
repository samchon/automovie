# src/primitives/shapes/AutoMovieArchetypeBlock.ts#AutoMovieArchetypeBlock.part

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`part` delegates once to `src/internal/primitives/block/declareBlockPart.ts#declareBlockPart`. The public file imports only `@automovie/interface`, its own block helper and `IAutoMovieArchetypeSolid`; the helper imports only `@automovie/interface`, public `AutoMovieArchetypeMeasure`, public `AutoMovieArchetypePart` and the public block namespace type. It maps width, height and depth into one centred `box` shape and writes six outward face ports plus the selected mount port using fixed direction tables and symbolic `Measure.product` half and negative half expressions. No dimension is evaluated, clamped or repaired, and the authored `matter`, `drawing`, `by` and faulty values pass unchanged so Geometry computes extents and the compiler reports findings and mass.

- satisfied: true
