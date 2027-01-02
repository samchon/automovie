# src/geometry/surface/AutoMovieGeometryViewParallelAxis.ts#AutoMovieGeometryViewParallelAxis.create

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`create` forwards an origin declaration and fixed `u`/`v` axes to `src/internal/surface-frame/engineViewParallelAxis.ts#create`, returning an axis of parallel source planes translated by three admitted source curves independent of origin-path tangent. It owns shared parallel view axes in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one parallel axis or findings; origin coordinate curves and fixed axes are admitted once.
- Shape construction: Each section frame uses fixed `u`/`v` directions and origin coordinates evaluated from the three source curves at station; no mesh constructed.
- Spatial queries: Inapplicable; station-parametric origin evaluation.
- Coupling: `u`/`v` orthonormality and origin coordinate curves' admission are coupled to the axis result; invalid inputs return findings.
- Numerical decisions: Binary64 curve evaluation/frame construction in `engineViewParallelAxis.ts`.
- Approximation: Frames follow the declared source coordinate curves and fixed axes; no additional approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned axis owns its admitted source curves/axes and reuses them across queries; no global cache.
- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewParallelAxis.ts#AutoMovieGeometryViewParallelAxis.from

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`from` forwards a metre-declared parallel axis to `src/internal/surface-frame/engineViewParallelAxis.ts#from`, preparing the axis while retaining the exact declaration for tree serialization. It owns shared parallel-axis declaration admission in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One axis or findings is requested; declaration coordinates are scaled/admitted and retained on the axis.
- Shape construction: The source declaration's origin coordinate curves/axes construct the parallel view axis; the original declaration is kept unchanged for serialization.
- Spatial queries: Inapplicable; declaration-based axis construction.
- Coupling: Meter declaration fields, fixed axes and retained `parallel` declaration are coupled; invalid declarations return findings.
- Numerical decisions: Binary64 unit conversion/admission in `engineViewParallelAxis.ts` (declaration in metres, view frames in millimetres).
- Approximation: No approximation beyond binary64 conversion; source declaration retained verbatim.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned axis retains the authoritative declaration for `source` reads and reuses prepared curves; no global cache.
- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewParallelAxis.ts#AutoMovieGeometryViewParallelAxis.source

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`source` forwards an axis to `src/internal/surface-frame/engineViewParallelAxis.ts#source`, returning the actual declaration prepared by `from` or null for arbitrary/other-kind axes. It owns shared parallel-axis declaration retrieval in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One retained declaration or null is requested; constant-time recognition of axes produced by `from`.
- Shape construction: Inapplicable; metadata/declaration retrieval only.
- Spatial queries: Inapplicable; identity/kind check.
- Coupling: The returned declaration is coupled to the axis's retained authoritative source and must be the one prepared by `from`, not a reconstructed copy.
- Numerical decisions: No numerical arithmetic; identity/kind comparison.
- Approximation: Exact declaration retrieval; null for unsupported axes.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Reads the declaration retained on the axis from preparation without rebuilding; returns an explicit reference, no cache.
- satisfied: true
