# src/primitives/shapes/AutoMovieArchetypeTaper.ts#AutoMovieArchetypeTaper.oval

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`oval` delegates once to `src/internal/primitives/taper/declareTaperOval.ts#declareTaperOval`. The public file imports only `@automovie/interface`, its own taper helpers and `IAutoMovieArchetypeSolid`; the helper imports interface types, public `AutoMovieArchetypeContact`, public `AutoMovieArchetypeMeasure`, public `AutoMovieArchetypePart`, the public taper namespace type and its own `declareRisingStations`. It emits one `loft` leaf with elliptical section radii built as `Measure.product` half widths and depths, forwards authored station `middle` positions unchanged, exposes bottom, top and mount ports offset by those middles, carries authored station heights in `rising`, and adds handle sites via `Contact.of` using authored palm directions and symbolic middle offsets. All loft construction, volume, bounds and site realization belong to Geometry; the compiler binds expressions and reports station-order faults. Written cases `src/primitives/shapes/taper.test.ts#taper oval volume and non-turning handle`, `#taper oval composes with a turned vessel stopper`, `#taper oval passes off-axis middles to stations, ports and handles`, `#taper binds symbolic sizes and follows rotated and mirrored uses` and `#taper oval reports its source station out of order and keeps a valid square sibling` cover ordinary, middle, symbolic/transformed, composed and faulty declarations and are unexecuted here.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeTaper.ts#AutoMovieArchetypeTaper.square

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`square` delegates once to `src/internal/primitives/taper/declareTaperSquare.ts#declareTaperSquare`. It maps authored station widths, depths, cuts and middles into loft section point arrays using only symbolic `Measure.sum`, `difference` and `product` nodes; no coordinate is reduced numerically. It exposes bottom, top and mount ports at station middles, `rising` entries for authored station heights, and `Contact.of` handle sites with optional middle offsets. Cut rounding, chamfer geometry, volume, bounds and sites are Geometry's responsibility; the compiler reports ordering and shape findings. Written cases `src/primitives/shapes/taper.test.ts#taper square volumes without and with cut corners`, `#taper square middle moves sections and top port`, `#taper square handles carry middle and palm`, `#taper mounts at top and exposes bottom port`, `#taper binds symbolic sizes and follows rotated and mirrored uses` and `#taper square reports its source station out of order and keeps a valid oval sibling` cover ordinary, symbolic/transformed and faulty inputs and remain unexecuted here.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeTaper.ts#AutoMovieArchetypeTaper.convex

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`convex` delegates once to `src/internal/primitives/taper/declareTaperConvex.ts#declareTaperConvex`. It converts authored tuple/vector points into interface points without computing a hull, emits one `convex` leaf, places `bottom`, `top` and `base` ports through `bounds` projections with centered X/Z and min/max Y, and adds handle sites via `Contact.of` from authored palm, middle and length values. Hull construction, volume, inertia, bounds projection and site realization are Geometry's work; the compiler binds authored expressions and reports impossible geometry. Written case `src/primitives/shapes/taper.test.ts#taper convex hull declares corners, bounds-aligned ports and handles` checks a five-corner pyramid body with handles and a top mount; it is written and unexecuted here. No tolerance, heuristic, solving or repair occurs in the builder or its helper.

- satisfied: true
