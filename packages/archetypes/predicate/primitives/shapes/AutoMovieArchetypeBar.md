# src/primitives/shapes/AutoMovieArchetypeBar.ts#AutoMovieArchetypeBar.straight

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`straight` delegates once to `src/internal/primitives/bar/declareBarStraight.ts#declareBarStraight`. The public file imports only `@automovie/interface`, its own bar helpers and `IAutoMovieArchetypeSolid`; the helper imports the public `AutoMovieArchetypeMeasure`, public `AutoMovieArchetypeContact` and public `AutoMovieArchetypePart` without templates or another builder's private file. The authored length, radius, bore, grips and mount choice map into one `tube` leaf, endpoints and mount ports, and `Contact.of` grip sites. The only derived values are symbolic `Measure.product` AST nodes for the half length and for every grip site frame; no numeric evaluation, fitting or repair occurs. Geometry owns shape, site projection, mass and bounds; the compiler owns symbol binding and findings.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeBar.ts#AutoMovieArchetypeBar.between

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`between` delegates once to `src/internal/primitives/bar/declareBarBetween.ts#declareBarBetween`. It builds one `strut` through the own-directory helper `barStrutShape`, which converts only local tuple/vector points to bound anchors (`pointOf`) and maps authored radius, bore, rim, round, matter and drawing unchanged; walled and solid variants are selected structurally, not numerically. End ports use `along` projections at fractions 0 and 1 in every anchor case, so the compiler's `alongStation` owns tangent/normal frames. No authored input is repaired or evaluated and no template or foreign private helper is called.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeBar.ts#AutoMovieArchetypeBar.bent

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`bent` delegates once to `src/internal/primitives/bar/declareBarBent.ts#declareBarBent`. The helper converts authored local points and flat-section across to bound vectors through its own `pointOf` adapter, emits one round or flat `path` shape, passes `bendRadius`, `inner`, `section`, `round` and `closed` choices unchanged, and places `base`, `start` and `end` ports with `along` projections at 0 and 1. Fillet evaluation, path tessellation, mass and bounds belong to `@automovie/geometry` and the compiler; no corner radius or length is computed, clamped or rejected here.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeBar.ts#AutoMovieArchetypeBar.spanBetweenSurfaces

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`spanBetweenSurfaces` delegates once to `src/internal/primitives/bar/declareBarSpanBetweenSurfaces.ts#declareBarSpanBetweenSurfaces`. It reuses the own-directory `barStrutShape`, emits the same `base`, `from` and `to` ports with `along` fractions 0 and 1, and forwards the authored `surfaceEnds` object unchanged into the strut shape. It performs no surface lookup, ray, hit, trim, standoff or gap solve; the compiler and Geometry own surface termination and findings. All source inputs pass through without local calculation.

- satisfied: true
