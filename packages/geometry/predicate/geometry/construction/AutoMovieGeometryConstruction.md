# src/geometry/construction/AutoMovieGeometryConstruction.ts#AutoMovieGeometryConstruction.markConstructionCurves

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`markConstructionCurves` forwards the supplied construction curves and anchor to `src/internal/solid-construction/markConstructionCurves.ts#markConstructionCurves`, mapping each curve to an inspection `IAutoMovieMark` with legend label/colour from `MARK_CONSTRUCTION_CURVES_LEGEND.ts`. It owns the shared construction-mark conversion in Geometry, imports only `@automovie/interface` and internal modules, and calculates no volume, mass or inertia.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only inspection marks for the given curves are requested; one map pass produces one mark per curve in input order.
- Shape construction: Each mark embeds the curve's existing polyline shape unchanged (`points`, `closed`), so no geometry is rebuilt; the legend lookup supplies kind, label and colour.
- Spatial queries: Inapplicable; no spatial query or bounds are computed.
- Coupling: Path construction couples `anchor` and `curve.id` with the empty-anchor rule (`anchor === "" ? curve.id : anchor/id`), and kind/label/colour are coupled through the curve kind lookup.
- Numerical decisions: Only string concatenation and table lookup; no floating-point decisions.
- Approximation: Exact copy of curve points and closed flag into the mark; no approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless: marks are freshly allocated per call, with no prepared query, retained state or global cache. The legend is a read-only lookup table rather than a cached result on caller data.
- satisfied: true
