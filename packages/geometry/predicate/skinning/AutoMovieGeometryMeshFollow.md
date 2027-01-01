# src/skinning/AutoMovieGeometryMeshFollow.ts#box

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`box` delegates to `src/internal/mesh-follow/operations/boxMeshSheet.ts`. Physics's `prepareGarmentCarrying` supplies a neutral sheet and positions. Geometry returns a static hierarchy indexed by retained face. Collision response belongs to Physics.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. F retained faces produce F entries with no normals, skin weights or mass.
- Shape construction: Applied. `boxMeshFace` reads nine coordinate components per triangle. Separate minimum and maximum scans would need 18F reads instead of 9F.
- Spatial queries: Applied. `src/internal/mesh-query-hierarchy/buildMeshQueryHierarchy.ts` takes componentwise extrema over entries and child bounds. A descendant corner lies inside every ancestor. Partition order does not renumber faces.
- Coupling: Applied. Bounds depend only on the three vertices of each face. No joint or pose solve is needed.
- Numerical decisions: Applied. Each entry copies its extrema and calls `src/internal/scalar-arithmetic/scalarArithmetic/midpoint.ts` on three pairs. If their sum overflows, both operands have magnitude large enough for exact halving. This keeps partition centres finite without changing any bound. The hierarchy uses no exact projection predicates at construction.
- Approximation: Inapplicable. The boxes enclose the supplied planar triangles directly.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepareGarmentCarrying.ts` in Physics's `src/internal/garment-carry` builds the neutral hierarchy once and passes it to binding. `prepareGarmentTouch.ts` uses a separate working hierarchy for changing coordinates. Passing the neutral root into `prepareMeshFollow` saves one build per binding. A new connectivity table requires a matching root.

- satisfied: true

# src/skinning/AutoMovieGeometryMeshFollow.ts#find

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

# src/skinning/AutoMovieGeometryMeshFollow.ts#frame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/mesh-follow/operations/frameMeshFace.ts` takes an ordered triangle to the axes used by `src/internal/mesh-follow/bindMeshPoint.ts`. Physics's `prepareGarmentCarriers` uses the null result to reject a collapsed carrier.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Only three position rows enter the local axes. No neighboring normals or mass are prepared.
- Shape construction: Applied. Two edge differences and two cross products suffice. A mesh-wide normal pass would inspect F triangles for one requested frame.
- Spatial queries: Inapplicable. The supplied rows already identify the witness.
- Coupling: Applied. The first axis follows AB. The second normalizes AC cross AB. Crossing the second with the first supplies the last axis using that same orientation.
- Numerical decisions: Applied. Each cross component subtracts two products of coordinate differences. The 32-epsilon guard times edge length and the largest other component exceeds the error of those differences, products, subtraction and norm. Tiny or nonfinite norms and uncertain area take one `finiteBinary64Grid` of the nine original coordinates. Three integer minors vanish together exactly for a collapsed face. Otherwise `unit` divides by the largest absolute component before normalization, leaving at least one component of magnitude one even for area 2^-1200.
- Approximation: Inapplicable. The frame is defined on the given triangle.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation computes one frame directly. `prepareMeshFollow` stores local offsets at binding and `followMesh` reads frames at the current pose. No coordinate-dependent frame persists inside this public operation after the call.

- satisfied: true

# src/skinning/AutoMovieGeometryMeshFollow.ts#measure

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/mesh-follow/operations/measureMeshFace.ts` projects one point onto one indexed triangle. The anchored branch of `prepareMeshFollow` consumes the squared distance and shares written into caller storage.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Three indices and nine coordinate values give one squared distance and three weights. No square root is needed for a squared cutoff.
- Shape construction: Inapplicable. The three corners already exist.
- Spatial queries: Applied. `src/internal/triangle-geometry/closestPointOnTriangle.ts` selects a vertex, an edge projection or the interior projection. Degenerate triangles fall back to edges. No hierarchy nodes are visited.
- Coupling: Applied. The same region decision supplies the weights and distance. Independent searches for each would repeat the projection.
- Numerical decisions: Reviewed. The direct path rescales extreme differences and calls `projectTriangleGrid` for ambiguous signs. The projection's stated squared error is 2^-40 times the square of the component sum of AB, AC and AP. Geometry's hierarchy search uses `prepareMeshDistance` to refine overlapping intervals.
- Approximation: Applied. The distance here is a rounded witness. Physics now uses localMeshPlace through prepareGarmentTouch.near. When the folded square 1/(1+2^-56) rounds to one, prepareMeshDistance.compare subtracts cross products of exact fractions on overlap. A true equality passes to the ordinal comparison. The caller never ranks the returned rounded witnesses itself.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The caller supplies the shares buffer. `prepareMeshFollow` reuses one buffer across anchored points and `prepareGarmentTouch.near` saves the winning shares before the next projection. A new coordinate table is read directly with the original indices. No geometry builds or retained cross-call scratch are needed.

- satisfied: true

# src/skinning/AutoMovieGeometryMeshFollow.ts#prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/mesh-follow/operations/prepareMeshFollow.ts` prepares a neutral sheet, then binds the supplied points and returns a pose evaluator. Physics's `src/internal/garment-carry/prepareGarmentCarrying.ts` supplies the lattice and uses the evaluator. Geometry owns surface attachment. The caller owns subsequent contact resolution.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Invalid spacing, detour and home radius are refused in that order before topology construction. Nonmanifold and empty sheets are refused before boxing.
- Shape construction: Applied. For P points at most 8P nonzero lattice terms enter binding. A point at a lattice node needs one corner instead of eight. No body mass is evaluated.
- Spatial queries: Applied. `findMeshPlace` supplies the nearest place. `prepareMeshReach` restricts a disconnected choice to the connected neighborhood. `nearestRound` compares candidate projections when the unconstrained choice cannot carry the point.
- Coupling: Applied. A corner key includes its face so two layers can share a spatial lattice without taking each other's motion. `bindMeshPoint` stores the offset along the neutral frame.
- Numerical decisions: Applied. `prepareMeshReach` carries the greatest squared distance along the cheapest connected path. The first predecessor popped has minimum path cost, so taking its maximum with the destination cost is final. `prepareMeshDistance` refines at most once per discovered face, including when comparing two costs that saturate. `nearestRound` resolves ties by connectivity then ordinal. `carryFrame` tries adjacent frames after exact collapse and reports the original ordinal if none works.
- Approximation: Unresolved. A fixed hinge at x = 1/8 between two corners at x = 0 and 1/4 can move to (1/16, 0, 1/16) in the interpolant when the right panel turns ninety degrees. Physics passes cloth.held into prepareMeshFollow through prepareGarmentCarrying. Those points use the anchor frame directly and keep this hinge fixed. For adjustable points the interpolant remains. Geometry and Physics still need to bound its error after settlement or use direct evaluation when contact could change.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A supplied sheet and root avoid both builds. Otherwise `prepareMeshSheet` and `boxMeshSheet` each run once before the returned binder. Within a binding, `free` shares nearest places and `known` shares bound corner-face pairs. Poses reuse the binding while reading current coordinates. The caller must replace topology and neutral bindings after relevant edits. Appearance alone is absent from the inputs.

- satisfied: true

# src/skinning/AutoMovieGeometryMeshFollow.ts#prepareSheet

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/mesh-follow/operations/prepareMeshSheet.ts` indexes an indexed triangle surface by vertex incidence. Physics's `prepareGarmentCarrying` passes the result to both hierarchy construction and surface binding. Retained face numbers remain distinct from source triangle ordinals.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The operation reads only source indices and vertex count. It reads zero coordinates and performs no mass aggregation.
- Shape construction: Applied. Repeated-row triangles contribute no incidence entries. For K retained triangles the compressed table contains 3K incident references and V+1 offsets. `ordinals` records the source index before compaction.
- Spatial queries: Applied. Looking up a vertex of degree d reads d references instead of scanning K triangles. The stable fill loop keeps input order for ties.
- Coupling: Applied. One undirected edge count supplies both rim vertices and free opposite sides. The first edge reaching three uses records its source face.
- Numerical decisions: Applied. `src/internal/mesh-topology/physicalMeshPartition/createMeshEdgeKey.ts` selects one representation per sheet. When V² is safe the largest possible key is V²−1. Otherwise a delimiter separates the integer endpoints. Both passes order each pair, and rim marking uses the original endpoints directly. No key decoding or floating-point equality of positions is needed.
- Approximation: Inapplicable. Incidence uses row identity without a geometric weld tolerance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call builds one connectivity table. `prepareMeshFollow` accepts that table unchanged. Pose edits can reuse it because no coordinate enters the edge keys. A change to row count or triangle order requires new incidence and ordinal arrays. No table is looked up by object identity outside this preparation.

- satisfied: true

# src/skinning/AutoMovieGeometryMeshFollow.ts#spread

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/mesh-follow/operations/spreadMeshSheet.ts` starts at the caller's face and visits incident faces meeting the closed ball. The visitor can stop before expansion of the current face. The operation provides a static traversal and makes no physical contact decision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A visitor accepting the seed costs one visit and zero projections, whereas materializing the reachable component first would visit every admitted face.
- Shape construction: Inapplicable. The supplied incidence table and positions define the surface.
- Spatial queries: Applied. Each expanded face opens its three incidence lists in corner order. The sum of their lengths bounds candidate checks. The insertion-ordered set gives at most one visitor call per admitted face. Rejected candidates can be projected again from another vertex.
- Coupling: Applied. The seed is admitted by the caller. All other admissions require both adjacency to the frontier and a squared distance at most the squared radius.
- Numerical decisions: Applied. `src/internal/mesh-follow/prepareMeshDistance.ts` bounds the rounded radius square by one relative epsilon plus a minimum subnormal. Overlap, including two zeros or infinities from squaring, uses `src/internal/surface-tree/withinSurfaceRadius.ts` with the original radius. It scales the integer residual and the squared significand to a common exponent and admits equality.
- Approximation: Applied. The triangle interval includes twice the squared projection allowance plus sixteen minimum subnormals. Each candidate comparison uses zero or one exact triangle projection. A rejected face cannot extend the frontier even when its rounded distance ties the rounded radius.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The incidence preparation is reused without a rebuild. Each traversal starts a new set and a single shares buffer. Changes to the radius, coordinates or early-stop callback therefore leave no previous frontier in the next walk. No persistent cache or mass-dependent state is involved.

- satisfied: true

# src/skinning/AutoMovieGeometryMeshFollow.ts#local

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Physics calls this operation from src/internal/garment-carry/prepareGarmentTouch.ts in near. Geometry's src/internal/mesh-follow/localMeshPlace.ts returns the nearest encountered face, squared distance and shares. Physics reads the normal and applies the sign and response. This is a local walk, so a closer disconnected sheet does not move the attachment.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Starting from one face, only the winner expands its incident lists. No hierarchy, mass or normals are built.
- Shape construction: Inapplicable. The positions and indexed triangles are supplied.
- Spatial queries: Applied. Each move decreases the ordered pair of adjusted distance and ordinal. The stamp permits at most F projections for F encountered faces, against three visits per triangle in a full scan of all its incident vertex lists. An isolated face needs one projection even with D disconnected triangles, against D+1 globally. The shared edge belongs to the lower retained ordinal on a tie.
- Coupling: Applied. localMeshPlace saves all three weights with each new incumbent before the next measure overwrites them. The final witness thus needs no repeat projection.
- Numerical decisions: Applied. src/internal/mesh-follow/prepareMeshDistance.ts compares disjoint residual intervals directly and refines overlapping trials at most once per face. Equal offsets cancel. For unequal offsets, farther encloses both square roots before monotone subtraction, then compareSeparationGaps compares exact radicals on overlap. Reversing the winding leaves each projected point unchanged.
- Approximation: Applied. closestPointOnTriangle supplies a rounded witness. Its squared error bound of 2^-40 times the squared component sum is doubled for interval construction. A saturated square supplies no positive lower bound. Selection uses the exact fallback where the interval cannot decide.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

prepareGarmentTouch.beginVisit changes the stamp before each walk and clears marks on wraparound. The caller retains the incidence table while connectivity is unchanged. localMeshPlace starts a new distance query with current positions and offsets each time. Reversing a pose therefore reuses the same lists without reusing a prior winner.

- satisfied: true
