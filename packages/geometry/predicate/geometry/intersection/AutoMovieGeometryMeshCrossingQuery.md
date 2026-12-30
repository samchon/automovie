# src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts#AutoMovieGeometryMeshCrossingQuery.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A prepared target copies triangle indices and reads positions into ordinal records. The query owns a static snapshot for repeated intersections, including an empty target.

Source and cases include [AutoMovieGeometryMeshCrossingQuery.prepare](../../../src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts), [prepareMeshCrossingGeometry](../../../src/internal/mesh-crossing/prepareMeshCrossingGeometry.ts) and [AutoMovieGeometryMeshCrossingQuery.test.ts, line 8](../../../src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts#L8).

The earlier record reports 24 cases passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts#prunes resident crossing trees without rereading subject bounds`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Build one hierarchy for a nonempty target and none for an empty one. Recreating a target for q subjects would build q trees. Include triangle copying and the partition cost before counting traversal savings. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Preparation copies triangle records and preserves ordinals. It does not remesh or weld the target.
- Spatial queries: Construct leaf intervals from coordinate extrema and parent intervals by union. Check enclosure for every vertex, then count visits on separated and coincident meshes.
- Coupling: Bounds depend on the same copied coordinates as the strict triangle predicate. Partition order must preserve source ordinals.
- Numerical decisions: Compare leaf bounds and every source ordinal with an exhaustive record built directly from the indexed coordinates. Include implicit indices, coplanar triangles and isolated point contact.
- Approximation: The surface is the supplied triangle set. The hierarchy must enclose it without introducing a fitted replacement.

The work comparison for `prepare` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The snapshot owns its index copy and records. Mutating the caller’s positions must leave its first and later probes unchanged. Replace coordinates through withPositions and check the restored query against new preparation. Current evidence does not establish the full reuse and invalidation comparison for `prepare`.

- satisfied: false

# src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts#AutoMovieGeometryMeshCrossingQuery.prepareSelf

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The bound self-query fixes topology and physical vertex identities. Repeated coordinate sets supply static crossing and facing-pair measurements with incident neighbours excluded.

Source and cases include [AutoMovieGeometryMeshCrossingQuery.prepareSelf](../../../src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts), [prepareMeshSelfContact](../../../src/internal/mesh-crossing/prepareMeshSelfContact.ts) and [AutoMovieGeometryMeshCrossingQuery.test.ts, line 88](../../../src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts#L88) and [posed pair controls](../../../src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts#L590).

The previous passing batch did not identify the current source revision. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts#Prepare physical triangle indices without copying every vertex identity`

`src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts#prepareSelf reports self-crossings, facing pairs, observer vertices and refuses invalid options`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Prepare the position and physical index streams once. Count one hierarchy initialization and in-place refits for later poses. Compare with rebuilding for each pose and include the cost of optional facing pairs. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Physical IDs identify neighbours without changing the rendered triangle order. No posed mesh is emitted.
- Spatial queries: Compare refitted candidate boxes with exhaustive unordered pairs at the stated margin. Count box visits, primitive calls and any distance witnesses on each face.
- Coupling: Neighbour exclusions use the rest topology. Distances and facing decisions use the current posed coordinates. Nested queries must keep independent scratch state.
- Numerical decisions: Compare all unordered non-neighbour pairs with independent triangle predicates. Check shared physical vertices, zero-area faces, margin and interior tolerance, including the first invalid option.
- Approximation: Static pair results do not bound motion between poses. Check the computed separation against both closest-point witnesses.

The work comparison for `prepareSelf` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The writable hierarchy belongs to one topology. A coordinate edit must preserve source ordinals through refit. Replacing the physical map requires preparation. Compare nested callback results, a pose edit and its undo with new queries. Current evidence does not establish the full reuse and invalidation comparison for `prepareSelf`.

- satisfied: false

# src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts#AutoMovieGeometryMeshCrossingQuery.measure

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The static overload prepares the second mesh and then measures the first. The order determines the two sets of reported triangle ordinals and the ownership of tie breaks.

Source and cases include [AutoMovieGeometryMeshCrossingQuery.measure](../../../src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts), [prepareMeshCrossingGeometry](../../../src/internal/mesh-crossing/prepareMeshCrossingGeometry.ts), [measureMeshCrossings](../../../src/internal/mesh-crossing/measureMeshCrossings.ts) and [AutoMovieGeometryMeshCrossingQuery.test.ts, line 162](../../../src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts#L162).

The previous passing batch did not identify the current source revision. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts#distinguishes true crossings, coplanar overlap and shared edges or points`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Count one target build per one-shot call. Direct all-pairs checking requires mn tests for m and n triangles. For separated root boxes expect zero primitive pairs after the bounds check. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: The two input meshes remain unmodified. Preparation builds one target index without altering face connectivity.
- Spatial queries: Compare padded box exclusions with direct enumeration, covering tiny separations and shared extrema. Record both candidate counts and accepted ordinals.
- Coupling: The static method delegates to prepare(second).measure(first, options). Report order therefore follows the supplied orientation of the mesh pair.
- Numerical decisions: Compare penetrating, coplanar and edge-only pairs with independent exact orientation signs. Inspect the distinction between a small interior fraction and a true endpoint touch.
- Approximation: Compare strict transverse and coplanar overlap on the original faces. No penetration depth or swept motion is inferred.

The work comparison for `measure` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The temporary target lasts through this call. Repeated use of an unchanged second mesh should use prepare. Compare position edits on either side and restoration with exhaustive fresh pairs. Current evidence does not establish the full reuse and invalidation comparison for `measure`.

- satisfied: false

# src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts#AutoMovieGeometryMeshCrossingQuery.prototype.measure

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The instance overload compares a subject with a retained target and reports all hits or the selected first hit per triangle. Ties must remain deterministic across hierarchy layouts.

Source and cases include [AutoMovieGeometryMeshCrossingQuery.prototype.measure](../../../src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts), [measureMeshCrossings](../../../src/internal/mesh-crossing/measureMeshCrossings.ts) and [AutoMovieGeometryMeshCrossingQuery.test.ts, line 405](../../../src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts#L405).

The previous passing batch did not identify the current source revision. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts#selects one or all pairs and recognizes a crossing immediately inside the authored tolerance`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For the separated n-pair fixtures the public target is at most 1+n(1+2⌈log₂n⌉) node low reads and 12n box tests against n² primitive pairs. Count actual exact tests separately. Fully overlapping boxes need a different bound. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Report the actual source face pairs. No new triangles or mass quantities are constructed.
- Spatial queries: Use placedCoordinateRounding at the common reach for conservative candidate boxes. Compare node visits, tested pairs and grid-cell tie order with brute force. Dense overlap may still require quadratic work.
- Coupling: Plane overlap and transverse penetration require different predicates. Each uses the same subject ordinal and target candidates.
- Numerical decisions: Verify each witness against both triangle interiors. Compare near-tolerance and coplanar classifications, ordinals, filters and ordered results with an exhaustive loop on the same triangles.
- Approximation: Distinguish coplanarity at placement precision from an interior tolerance chosen by the caller. Validate both against independently positioned triangles.

The work comparison for `measure` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A prepared target needs no new build on later calls. Compare raw subjects before and after a position change, then restore the subject and check every reported pair against a fresh query. Current evidence does not establish the full reuse and invalidation comparison for `measure`.

- satisfied: false

# src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts#AutoMovieGeometryMeshCrossingQuery.prototype.crosses

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The boolean query can stop at the first accepted transverse point. It supports either a raw subject or a prepared snapshot without materializing a complete report.

Source and cases include [AutoMovieGeometryMeshCrossingQuery.prototype.crosses](../../../src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts), [measureMeshCrossings](../../../src/internal/mesh-crossing/measureMeshCrossings.ts) and [AutoMovieGeometryMeshCrossingQuery.test.ts, line 134](../../../src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts#L134).

The previous passing batch did not identify the current source revision. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts#uses prepared subject ordinals and invalidates only a refitted snapshot`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A disjoint prepared root should skip every primitive. On the public early-hit fixture count at most three prepared subject bound reads. Compare with measuring all overlaps and then testing the report length. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: The existence query needs no complete list of all intersections or new faces.
- Spatial queries: A prepared subject permits root rejection with the same padding as the subsequent traversal. Check equality at each boundary and validate the first accepted witness on both primitives.
- Coupling: The stopAtFirst path shares candidate and predicate order with the full report. An acceptance callback can change which candidate ends the search.
- Numerical decisions: Compare the boolean with exhaustive existence under the same acceptance callback. Reject the first incident candidate to check that traversal continues and test a shared-edge pair.
- Approximation: The result concerns only strict static overlap. A negative result does not establish separation by a positive margin.

The work comparison for `crosses` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepared subject and target supply their resident root bounds. Raw subjects require coordinate reads. Compare the first hit, later hits, coordinate replacement and undo for both representations. Current evidence does not establish the full reuse and invalidation comparison for `crosses`.

- satisfied: false

# src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts#AutoMovieGeometryMeshCrossingQuery.prototype.withPositions

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Coordinate replacement preserves the source topology and returns another snapshot. Existing readers of the previous snapshot must still see the original mesh.

Source and cases include [AutoMovieGeometryMeshCrossingQuery.prototype.withPositions](../../../src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts), [replaceMeshCrossingPositions](../../../src/internal/mesh-crossing/replaceMeshCrossingPositions.ts) and [AutoMovieGeometryMeshCrossingQuery.test.ts, line 513](../../../src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts#L513).

The previous passing batch did not identify the current source revision. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts#rebinds its prepared hierarchy to new positions without changing the original reads`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Read n replacement triangles and refit the retained partition by ordinal. Count zero new partition sorts against a fresh hierarchy build. Account for the new records and copied hierarchy separately from a writable self-query. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Replacement rebuilds triangle records for the supplied coordinates without reordering the source mesh.
- Spatial queries: Refit every child bound from the replacement triangles before merging parent extrema. Check moved triangles outside the old root and nearly touching faces against fresh traversal.
- Coupling: The old partition remains usable only for the same ordinal topology. Position cardinality guards the remapping.
- Numerical decisions: Compare extrema and intersection witnesses with an independently rebuilt mesh. Collapse and restore the last triangle and reject a different position cardinality without changing the old result.
- Approximation: Bounds must enclose the represented replacement mesh even after a large displacement. No deformation estimate substitutes for a refit.

The work comparison for `withPositions` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The refit shares the fixed indices and preserves the ordinal lookup. It cannot mutate an immutable predecessor. Check the old query after both edits and compare the restored snapshot with fresh preparation. Current evidence does not establish the full reuse and invalidation comparison for `withPositions`.

- satisfied: false
