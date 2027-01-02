# src/skinning/mesh-follow/find.ts#find

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/mesh-follow/operations/findMeshPlace.ts` searches the caller's hierarchy for the closest permitted place. Physics's `src/internal/garment-carry/prepareGarmentTouch.ts` supplies offsets and a thickness allowance. The result keeps squared distance and barycentric shares, leaving the response to the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The walk allocates three scratch weights once. It copies the winning shares before another candidate can overwrite them.
- Shape construction: Inapplicable. The caller supplies the indexed sheet.
- Spatial queries: Reviewed. `boundMeshQueryPoint` orders child visits. A root outside the exclusive squared cutoff needs one node visit and zero triangle projections against F for a flat scan. Equal eligible distances prefer the lower face ordinal. With offsets the node gap subtracts the caller's upper bound on all offsets, and leaves subtract the actual offset.
- Coupling: Applied. `src/internal/mesh-follow/prepareMeshDistance.ts` reads the three corners into reusable storage and calls `closestPointOnTriangle` for both the score and the barycentric shares. Only an ambiguous comparison needs another projection, cached once per candidate.
- Numerical decisions: Applied. Each box component takes a difference and a square, followed by at most two sums. `excluded` subtracts eight epsilons of the finite square and eight minimum subnormals to cover those roundings, including overflow clipped to the largest finite value. A partial sum is already a lower bound before rounding. A branch can lose only against the exclusive cutoff or a strictly smaller incumbent upper bound. With offsets, `farther` widens both roots by one relative epsilon before monotone subtraction. Physics's `prepareGarmentTouch.any` rounds its squared search radius upward. Before comparing offsets, findMeshPlace also calls prepareMeshDistance.within with the original exclusive radius. On overlap, withinSurfaceRadius compares the exact residual fraction against the dyadic square, excluding equality even if the rounded squared bound grew.
- Approximation: Applied. For component sum S of AB, AC and AP, `prepareMeshDistance.measure` doubles the 2^-40 S² projection allowance and adds sixteen minimum subnormals. A saturated result has lower bound zero. Overlap invokes `src/internal/triangle-geometry/exactTriangleWitness.ts` at most once per visited face. `below` compares the residual fraction to the exact dyadic cutoff. `compare` cross-multiplies fractions or uses `src/internal/shape-separation/compareSeparationGaps.ts` to order unequal offsets before breaking exact ties by face. Shares and squared distance remain binary64 outputs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`find` builds zero indexes. `prepareMeshFollow` reuses one neutral root across lattice probes. Physics refits moving bounds in `prepareGarmentTouch`. The incumbent, gap and weights belong to one search, so a previous cutoff or offset cannot suppress the next answer.

- satisfied: true
