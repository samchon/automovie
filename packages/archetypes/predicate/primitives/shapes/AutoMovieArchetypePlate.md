# src/primitives/shapes/AutoMovieArchetypePlate.ts#AutoMovieArchetypePlate.part

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`part` delegates once to `src/internal/primitives/plate/declarePlatePart.ts#declarePlatePart`. The public file imports only `@automovie/interface`, its own plate helpers, the public outline type and `IAutoMovieArchetypeSolid`; the helper imports interface types, public `AutoMovieArchetypeMeasure`, public `AutoMovieArchetypePart` and the public plate namespace type. It emits one `extrusion` leaf with the authored outline, holes, rectangular holes, hole grid, worked edge and thickness, and back, front and selectable base facing ports whose offsets are symbolic `Measure.product` half-depth expressions. Hole unions, grids, edge work, volume and bounds are Geometry's responsibility; the builder evaluates and repairs nothing and uses no template.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypePlate.ts#AutoMovieArchetypePlate.between

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`between` delegates once to `src/internal/primitives/plate/declarePlateBetween.ts#declarePlateBetween`. It uses its own `pointOf` adapter to convert local tuples/vectors and emits one `strut` leaf with the authored strut section width, depth and optional across direction; `base`, `from` and `to` ports use `along` projections at fractions 0 and 1 for every point or anchor, so aligned station frames are evaluated by Geometry. No coordinate, length, section fit, volume or alignment is computed or repaired here; Geometry owns shape form, mass and projection, and the compiler owns binding and findings.

- satisfied: true
