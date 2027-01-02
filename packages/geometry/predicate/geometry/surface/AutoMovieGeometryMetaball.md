# src/geometry/surface/AutoMovieGeometryMetaball.ts#AutoMovieGeometryMetaball.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepare` forwards a metaball model and optional previous prepared snapshot to `src/internal/metaball/prepareMetaball.ts#prepareMetaball`, snapshotting coefficients and indexing support boxes for density/sample/extract queries. It owns shared metaball preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one reusable field snapshot; coefficients are copied and supports indexed once, with optional tile-frontier reuse from `previous`.
- Shape construction: The implicit cubic density field and support boxes are constructed from the supplied balls; unbounded extractions reuse unchanged tiles around edited supports and re-extract local tiles only, copying the rest.
- Spatial queries: Overlapping supports are visited in fixed order; a query inside every support costs linear time in balls. Tile frontiers from a compatible previous snapshot are reused around changed support boxes unless surface reach/contact invalidates them.
- Coupling: Coefficients, previous snapshot compatibility, support boxes and tile frontiers are coupled; blank/duplicate keys, nonpositive coefficients and support/density/gradient bound overflow throw `RangeError`.
- Numerical decisions: Binary64 support/density/gradient bound checks in `prepareMetaball.ts`; out-of-range bounds throw rather than clamping.
- Approximation: Tiles/extraction frontiers are reused only when compatibility/reach/contact conditions permit, preserving exact local isolation; no hidden approximation of changed tiles.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned `IPrepared` owns an immutable snapshot independent of later edits and exposes its retained tile frontier explicitly; `previous` reuse is argument-driven, not a global cache. Caller-visible retention avoids hidden state.
- satisfied: true

# src/geometry/surface/AutoMovieGeometryMetaball.ts#AutoMovieGeometryMetaball.IPrepared.density

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IPrepared.density` is implemented by the snapshot returned from `prepareMetaball` (`src/internal/metaball/prepareMetaball.ts`), evaluating the density field alone without differentiating kernels. It owns density-only queries in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the scalar density is requested; support-box pruning restricts kernel evaluation to overlapping balls, and no gradient derivatives are computed.
- Shape construction: Inapplicable; evaluates the existing cubic density field at one point.
- Spatial queries: Support-box hierarchy/pruning avoids kernels outside their supports; overlapping supports visited in fixed order.
- Coupling: Density depends only on the frozen snapshot coefficients and supplied point; no derivative work is coupled in.
- Numerical decisions: Binary64 cubic kernel/density evaluation in `prepareMetaball.ts` and metaball helpers.
- Approximation: Exact evaluation of the declared cubic density field (within binary64 rounding); no approximation beyond the field definition.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Uses the snapshot's copied coefficients/support index without rebuilding; no per-query hidden cache.
- satisfied: true

# src/geometry/surface/AutoMovieGeometryMetaball.ts#AutoMovieGeometryMetaball.IPrepared.sample

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IPrepared.sample` is implemented by the snapshot from `prepareMetaball`, evaluating density, gradient, normalized negative-gradient normal and stationary threshold at a finite local point in metres. It owns consistent field sample queries in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one sample plus gradient and normal; one support-pruned evaluation computes density and its first derivatives together.
- Shape construction: Inapplicable; field evaluation at one point, not surface construction.
- Spatial queries: Support-box pruning avoids kernels outside support; overlapping supports visited in fixed order.
- Coupling: Density, gradient and normal are coupled from the same kernel evaluation; near underflow the normal direction is recovered before rounding the gradient components as documented.
- Numerical decisions: Binary64 density/gradient arithmetic; stationary point returns null normal with `stationaryThreshold` set; underflow-recovered direction may remain defined when gradient rounds to zero.
- Approximation: Exact evaluation of the declared field and its gradient within binary64; normal is normalized negative gradient with null/documented underflow behavior.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Uses frozen snapshot coefficients/support index without rebuilding; no hidden cache.
- satisfied: true

# src/geometry/surface/AutoMovieGeometryMetaball.ts#AutoMovieGeometryMetaball.IPrepared.extract

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IPrepared.extract` is implemented by the snapshot from `prepareMetaball`, extracting an indexed mesh with analytic vertex normals under options for spacing, density error, cell/evaluation/vertex/triangle/byte budgets and retention. It owns metaball surface extraction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests an indexed mesh plus findings; candidate lattice cells are generated around support boxes and bounded by `maxCells`, `maxEvaluations`, `maxVertices`, `maxTriangles`, `maxBytes`.
- Shape construction: Surface extraction samples the density field on the chosen lattice spacing and forms cell faces with density intervals enclosing actual density; vertices are deduplicated, triangles deduped by endpoints, and analytic gradient normals assigned.
- Spatial queries: Support boxes/tiles limit candidate lattice cells to where balls overlap; extraction visits reachable cells and evaluates only required grid points/boxes, with optional tile-frontier retention for later edits.
- Coupling: Spacing determines grid accuracy; density tolerance bounds whole emitting cells; budgets cap cells/evaluations/vertices/triangles/bytes; `retain` controls keeping frontier unless any limit is set.
- Numerical decisions: Binary64 interval enclosures of cell density decide error tolerance; isolated-band results may be `unresolved`/`singular`/`budget`/`invalid-mesh`/`empty` per `IError`.
- Approximation: Density error bounds are explicit per emitting cell and do not bound metric distance; inconclusive bounds return the mesh with unresolved findings; sampling cannot certify continuous level-set topology, as documented.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Extraction reuses the snapshot's copied field/support index and any compatible previous frontier (`prepare`), retaining a frontier only when `retain` is true and no limit is set; it is exposed via `frontier` rather than hidden globally.
- satisfied: true
