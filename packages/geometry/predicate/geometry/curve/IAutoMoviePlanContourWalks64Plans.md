# src/geometry/curve/IAutoMoviePlanContourWalks64Plans.ts#IAutoMoviePlanContourWalks64Plans.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IAutoMoviePlanContourWalks64Plans.prepare` is implemented by `prepare` inside `src/internal/curve/engineCurve/planContourWalks64.ts#planContourWalks64` and exposed through `AutoMovieGeometryCurve.planContourWalks64`. It prepares a slit walk for two or more ring indices, borrowing ring points and invoking the supplied insertion callback. It owns shared contour-walk preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests preparation for one selection; work is proportional to the selected rings and their slit joins (`AutoMovieGeometryContourSlit64.join`), with fewer than two rings returning without work.
- Shape construction: The prepared walk follows ring edges through `AutoMovieGeometryContourSlit64.join`, preserving ring order and point identities and inserting only callback-supplied source knots.
- Spatial queries: Inapplicable; a sequence of `join` calls computes the connection rather than searching a spatial index.
- Coupling: Preparation is coupled to the ring objects and callback identities; a selection already prepared keeps its first preparation, and preparation after resolution throws.
- Numerical decisions: No independent numerical decisions beyond `join`'s source-authoritative endpoints and the passed insertion parameters.
- Approximation: No approximation; the prepared walk stores the exact joined point sequence before later expansion.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The plan caches prepared walks in its own path tree keyed by ring IDs; repeated `prepare` for the same selection returns without recomputing, while distinct selections build once. State is explicit in the returned plan; no global or input-attached cache exists.
- satisfied: true

# src/geometry/curve/IAutoMoviePlanContourWalks64Plans.ts#IAutoMoviePlanContourWalks64Plans.resolve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IAutoMoviePlanContourWalks64Plans.resolve` is implemented by `resolve` inside `src/internal/curve/engineCurve/planContourWalks64.ts#planContourWalks64`. It resolves a nonempty selection, returning the singleton ring points or the prepared/expanded branch walk. It owns shared contour-walk resolution in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one point-array selection; a singleton borrows its ring points with no expansion, while a branch walk expands through later source knots once.
- Shape construction: Expansion follows each walk point's owning ring and identity callbacks (`planContourWalks64.ts#expand`), preserving borrowed point objects and skipping equal identities; the first resolve closes preparation.
- Spatial queries: Inapplicable; no spatial index is used, only path-tree lookup and source-owner callbacks.
- Coupling: Resolution couples to the plan's prepared tree and shared settled ring index maps; missing preparation or missing source identities throw, and repeated calls reuse the same expanded array without recomputing.
- Numerical decisions: No numerical solve; identity and ring membership comparisons decide expansion.
- Approximation: No approximation; returned arrays contain source-authored points and exact insertion callback results.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The plan retains the prepared tree, expanded arrays and settled identity maps so later resolves reuse them without rebuilding; preparation closes on first resolve. State is explicit in the plan and no global/hidden cache exists.
- satisfied: true
