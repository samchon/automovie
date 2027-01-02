# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.direction

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`direction` forwards the bone and local vector to `src/internal/curve/readCurveParentDirection.ts#readCurveParentDirection`, rotating the vector into world coordinates using the resolved proper rotation without translation. It owns parent-hierarchy rigid direction mapping in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the rotated world vector is requested; one frame lookup and matrix-vector product.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; lookup in the pre-resolved node frame map.
- Coupling: The operation reads the same resolved frame owned by the constructor's `prepareCurveParentContext`; unknown nodes or nonfinite results throw.
- Numerical decisions: Binary64 rotation from the frame rotation; results outside binary64 throw as documented.
- Approximation: Exact rigid rotation of the resolved frame; no approximation beyond the admitted frame composition.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The constructor resolved and stored all world frames once in private maps; repeated calls reuse them without recomposition. No global cache exists; invalidation is by constructing a new context.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.point

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`point` forwards bone and local millimetre point to `src/internal/curve/transformCurveParentFramePoint.ts#transformCurveParentFramePoint`, applying the resolved rotation and translation to world millimetres. It owns hierarchy point mapping in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the world point triple is requested; one frame lookup and affine transform.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; map lookup plus transform.
- Coupling: Translation and rotation are coupled from the same resolved parent-first frame; unknown nodes or out-of-binary64 results throw while partial overflows are handled per implementation.
- Numerical decisions: Binary64 rotate-and-translate in `transformCurveParentFramePoint.ts`.
- Approximation: Exact rigid transform of the resolved frame; no approximation beyond composition rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Reuses frames resolved once at construction; no per-call rebuild or hidden cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.inverseDirection

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`inverseDirection` forwards bone and world vector to `src/internal/curve/readInverseCurveParentDirection.ts#readInverseCurveParentDirection`, applying the transpose of the resolved proper rotation. It owns inverse rigid direction mapping in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the chart vector is requested; one frame lookup and transpose rotation.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; map lookup plus arithmetic.
- Coupling: Uses the same resolved frame rotation whose orthonormality is admitted by the constructor; unknown nodes or out-of-range results throw.
- Numerical decisions: Binary64 transpose product in `readInverseCurveParentDirection.ts`, subject to the admitted basis tolerance and accumulated composition error documented on the class.
- Approximation: Exact inverse of the admitted proper rotation; no additional approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Reuses constructor-resolved frames; no cache or rebuild per call.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.inversePoint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`inversePoint` dispatches to `src/internal/curve/readInverseCurveParentPoint.ts#readInverseCurveParentPoint` or, when a subclass overrides `inverseDirection`, to `transformInverseCurveParentPoint.ts#transformInverseCurveParentPoint`, pulling a world millimetre point into the node chart. It owns inverse hierarchy point mapping in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the local point triple is requested; one translation subtraction and inverse direction transform.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; map lookup plus arithmetic.
- Coupling: The dispatch couples translation subtraction to the overridable `inverseDirection` so subclasses observe the documented difference behavior; unknown nodes or nonfinite results throw.
- Numerical decisions: Binary64 subtract-and-rotate in `readInverseCurveParentPoint.ts`; override path recomputes differences through `this.inverseDirection` and enforces the same range checks.
- Approximation: Exact inverse rigid transform of resolved frames; no additional approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Reuses stored frames and the overridden method as appropriate; no hidden cache across calls.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.frame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`frame` forwards the bone to `src/internal/curve/readCurveParentFrame.ts#readCurveParentFrame`, returning an independent copy of the resolved world frame preserving node/parent keys. It owns frame snapshot reads in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One frame copy is requested; constant-size object copy from the stored map.
- Shape construction: Inapplicable; no geometry is built.
- Spatial queries: Inapplicable; map lookup only.
- Coupling: The returned copy is coupled to the resolved frame's values but detached so caller mutation cannot alter the context.
- Numerical decisions: Exact binary64 field copies; no arithmetic.
- Approximation: Exact copy; no approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Reuses the frame map built at construction and returns a fresh copy per call; no hidden cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.publish

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`publish` forwards edges, published map, region, bone and boundary to `src/internal/curve/publishCurveParentBoundary.ts#publishCurveParentBoundary`, admitting and freezing an owned boundary and retaining its genuine publication token. It owns shared boundary publication in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one authenticated publication token; work is O(1) map/edge lookup plus one boundary freeze.
- Shape construction: Boundary admission checks finite fields and declared edge routing before freezing a cloned boundary; invalid route or duplicate publication throws.
- Spatial queries: Inapplicable; routing-table lookup only.
- Coupling: Publication is coupled with the context's cloned edge declarations and published map so later binding can authenticate the exact token identity.
- Numerical decisions: Boundary field admission uses finite binary64 checks; no numerical solve is performed.
- Approximation: Exact freezing/copying of the admitted boundary; no approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The publication token and frozen boundary are retained in the context's own `published` map for later `bind` authentication; repeated publication of the same boundary is rejected rather than overwritten. State is explicit and per-context.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.bind

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`bind` forwards edges, published map, region, bone and token to `src/internal/curve/bindCurveParentBoundary.ts#bindCurveParentBoundary`, authenticating identity and returning the same immutable boundary. It owns shared boundary binding in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the authenticated boundary reference is requested; O(1) map lookup and identity comparison.
- Shape construction: Inapplicable; no geometry built.
- Spatial queries: Inapplicable; routing-table lookup only.
- Coupling: Bind checks the publication token against the context's stored token for the declared route/bone, coupling identity to the edge declaration; mismatches throw.
- Numerical decisions: No numerical arithmetic; exact object-identity check.
- Approximation: Exact authentication; no approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Reuses the context's retained publication map and returns the same frozen boundary object; no hidden cache or rebuild exists.
- satisfied: true
