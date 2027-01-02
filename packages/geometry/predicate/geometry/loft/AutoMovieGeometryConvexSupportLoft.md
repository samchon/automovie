# src/geometry/loft/AutoMovieGeometryConvexSupportLoft.ts#AutoMovieGeometryConvexSupportLoft.isValidControls

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`isValidControls` forwards six support-loft controls to `src/internal/loft/engineConvexSupportLoft.ts` (exported `isValidControls`), checking tolerance/work caps, direction-sine range and event budget. It owns shared convex-support control admission in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only Boolean control validity is requested; a constant-size check over the finite set of control fields.
- Shape construction: Inapplicable; no shape is built.
- Spatial queries: Inapplicable; no spatial query.
- Coupling: Tolerance/work caps, direction sine `(0,1)` and zero-valid event budget are checked together against the declared domains; plane cap is not compared to a recipe.
- Numerical decisions: Finite/range binary64 checks in `engineConvexSupportLoft.ts`.
- Approximation: Exact admission test; no approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache or retained state.
- satisfied: true

# src/geometry/loft/AutoMovieGeometryConvexSupportLoft.ts#AutoMovieGeometryConvexSupportLoft.realize

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`realize` forwards support-loft input to `src/internal/loft/engineConvexSupportLoft.ts#realize`, generating an open lateral mesh from cubic support coefficients and fixed oriented half-planes. It owns shared convex-support loft realization in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests lateral geometry and diagnostics; sections intersect half-planes as constraints change, with caps/interior explicitly not emitted.
- Shape construction: Boundary events detect active-constraint changes rather than physical branches; face normals come from face equations, and intervals are constructed from section/half-plane intersections.
- Spatial queries: Inapplicable; ordered section/constraint event sweeping rather than spatial query pruning.
- Coupling: Cubic support coefficients, half-plane constraints, event budgets and geometric intervals are coupled along the station sweep; unresolved charts/exhausted budgets refuse.
- Numerical decisions: Root classification is binary64 in the engine, refusing unresolved charts; error failure carries diagnostics.
- Approximation: Chord bound is explicitly limited to interpolation only (not event isolation, roundoff or source fit), and failures retain completed intervals with findings rather than claiming full validity.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; computed intervals/mesh are freshly built and no global cache is retained. On failure the completed intervals are returned for inspection as documented.
- satisfied: true
