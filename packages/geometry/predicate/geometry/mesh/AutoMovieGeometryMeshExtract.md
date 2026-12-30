# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.IUpright.cut

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryMeshExtract](../../../src/geometry/mesh/AutoMovieGeometryMeshExtract.ts) exposes `upright.cut` through both [prepareUpright and prepareAlong](../../../src/geometry/mesh/AutoMovieGeometryMeshExtract.ts). It intersects a captured metre mesh in millimetres above the shared referenced floor. The mask requires all three owners. A box rotated onto X and a Y-up surface with an isolated high vertex use the same station rule. Human's `src/internal/model/installModelSkin.ts` prepares a reader and Recovery's `src/internal/photo-measure/comparePhotoSurface.ts` accepts a prepared reader or a raw mesh. Geometry supplies static sections and leaves body interpretation to those consumers.

[AutoMovieGeometryMeshExtract.test.ts, line 135](../../../src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts#L135) covers selected and unrestricted cuts. An earlier Geometry suite recorded 6338 passing cases before the changes. The current reader and both consumers await same-revision results.

`src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts#identical upright cuts compare directions without projecting the surface again`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A height outside (0, crown − floor] cannot cross any referenced edge. The lower endpoint belongs to the above side. Return an independent empty cut without reading directions or asking for an index. With an interior cut, use the mask only for selected probes. A hit compares two scalars per requested direction. Zero shapes or mass aggregates are built for either path.
- Shape construction: `outlineWithHeights` inserts one point per distinct crossing edge, then directs each segment from descending to ascending in face order. The `chain` walk consumes every segment once. [encloseSectionChains](../../../src/internal/mesh-section/encloseSectionChains.ts) joins gaps before dropping enclosed rings. Compare reversed cyclic orderings, dangling counts, bridges and outer loops with the direct triangle walk.
- Spatial queries: [prepareSectionTriangles](../../../src/internal/mesh-section/prepareSectionTriangles.ts) prunes only when the smallest low is at least the station or the largest high is smaller. Min and max select stored heights exactly. Sorting hits by source triangle preserves the first crossing on equal support. Check that every extreme belongs to its crossing edge in the station plane. For n triangles with h crossings, the indexed path examines h candidate faces after at most n nonempty nodes. A retained cut visits none.
- Coupling: Count broken chains only when a dangling crossing requires that finding. A closed contour skips that extra traversal. Both selection slots use the same frame, heights and index. Only selected cuts consult the mask. Each incident edge contributes its stored point to directional supports and chains, with no coupled solve. Open, bridge and unclosed findings follow chain order.
- Numerical decisions: Compare vertex heights directly to the station. A mixed triangle has one vertex on one side and two on the other. Three classifications suffice in place of repeated endpoint differences. [wideSectionFraction](../../../src/internal/mesh-section/wideSectionFraction.ts) halves opposite heights before subtraction on overflow. [sectionCoordinate](../../../src/internal/mesh-section/sectionCoordinate.ts) blends endpoints if their difference overflows. No exact sign routine is needed for ordering represented scalar heights. The plane projection and crossing coordinates still require independent error checks.
- Approximation: Slice the original straight edges. [weldDistance](../../../src/internal/mesh-topology/weldDistance.ts) derives coincidence from coordinate reach. The caller's bridge covers additional gaps and reports each join. Compare both sides of those limits against the unjoined chain. In `AutoMovieGeometryMeshExtract.test.ts` an earlier check exposed overflow at opposite heights. A later selection passed 46 cases across seven suites. Neither run measures the new rejection path.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader owns two last-cut slots only when a mask distinguishes them. It compares station, bridge and ordered direction components with `Object.is`, copies direction pairs on a miss and clones loops, outer points, extremes and flags for each caller. For q identical in-range probes there is one slice and q detached outputs. Replaying the direct cut would perform q slices. Alternating unrestricted and restricted probes retain one result per slot. An out-of-range miss needs neither slot and cannot evict an interior result.

The public repeated-cut case records two component reads per direction for eight and sixteen directions, new work after reversal and restored extremes on undo. Its historical result does not establish zero probes beyond the referenced range, detached empties or index build counts in the new reader. Geometry must compare these, including caller mutation, with fresh cuts. Nothing persists beyond the prepared reader.

- satisfied: false

# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.outline

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`outline` in [AutoMovieGeometryMeshExtract](../../../src/geometry/mesh/AutoMovieGeometryMeshExtract.ts) supplies an ordered list of static plane cuts. It bypasses preparation when no stations are supplied. Otherwise it calls `prepareOutline(mesh, frame, axis)` once and forwards the current options. A closed box and an open triangle use the same cyclic chart axes and station order. [AutoMovieGeometryMeshExtract.test.ts, line 247](../../../src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts#L247) passed in the earlier engine suite. The new empty-list path awaits verification.

`src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts#outline skips direction reads and neighbour comparisons when omitted`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A zero-station request now reads zero mesh coordinates, indices, directions and frame components. Eager preparation of V vertices reads 3V coordinates even on that request. Nonempty lists need one height per vertex. Neither path constructs a source mesh or aggregates mass.
- Shape construction: The half-open edge rule in `outlineWithHeights` produces eight crossings on a triangulated cube's middle plane. The open triangle instead produces dangling and unclosed findings. Check ascending, descending and cyclic face orders before trusting the winding.
- Spatial queries: `sectionReader` scans one station directly or builds one interval index for a batch. Exact stored minima and maxima bound the same heights as a direct cut. Candidates return in source order. Compare shuffled stations against independent single-face cuts, retaining the first equal support and checking its point on the originating edge.
- Coupling: Directional extrema are independent until a jump threshold is supplied. Only an interior triple with three nonempty sets of extremes participates. The public 1, 2, 9 station case expects −3 mm at the middle. Gap findings precede jump findings. With no directions the jump pass has no entries to compare. For extreme reaches the shared [midpoint](../../../src/internal/scalar-arithmetic/scalarArithmetic/midpoint.ts) avoids forming an overflowing sum. Compare the middle deviation with an independent dyadic average.
- Numerical decisions: No exact scalar predicate is needed to order represented heights. Count one classification per corner of each admitted candidate. The direct control classifies all source faces. Reversed wide-height cases exercise scaled fractions and weighted coordinates. The scale-1e160 cube retains one loop and no flags in the historical case.
- Approximation: No sampled fit replaces the edge law. The weld and bridge distances control successive point merging and gap closure separately. The public gap case covers both sides of the bridge threshold. The 46-case run on an earlier working tree predates the empty-query and classification changes. Geometry needs counts and independent coordinate and finding comparisons on the current source.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A one-shot request retains no heights or tree after returning. Empty input builds neither. For q > 1 stations one projection pass and one [interval index](../../../src/internal/mesh-section/prepareSectionTriangles.ts) serve the batch. Repeating the one-shot API q times would project qV vertices. For repeated requests on unchanged inputs, callers can retain `prepareOutline` instead. `AutoMovieGeometryMeshExtract.test.ts` covers shuffled and individual cuts, with the earlier 71-case group passing on an earlier working tree. Geometry must still compare empty and nonempty requests, coordinate edits and undo on this revision.

- satisfied: false

# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.prepareAlong

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareAlong](../../../src/geometry/mesh/AutoMovieGeometryMeshExtract.ts) captures positions in metres, triangle ordinals, three orthonormal axes and an optional owner selection for millimetre sections. `axes[1]` defines height. The remaining axes set the chart orientation. Referenced vertices alone set the whole mesh's floor and crown, including for a selected cut. This covers a wheel along X and the Y-up call from `prepareUpright`. The public `prepareAlong cuts across the second of its axes` case in [AutoMovieGeometryMeshExtract.test.ts, line 355](../../../src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts#L355) was recorded in an earlier check. Geometry must establish the new capture and missing-chart behavior on the current revision.

`src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts#prepareAlong cuts across the second of its axes`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For V vertices, scale 3V source components and compute each projected height while those three values are available. This avoids rereading 3V scaled components to project a nonvertical axis. With a predicate but no owner coordinates an earlier preparation still evaluated every owner. The changed reader calls the predicate zero times without a usable chart and once per listed owner when both tables exist. Mesh reconstruction and mass sums remain zero.
- Shape construction: Capture the indexed triangles without generating faces or fitting a replacement. The index copy preserves face ordinals. Compare a section through the box against its analytic area and all three chart axes.
- Spatial queries: The floor and crown reduction visits the indexed occurrences. No spatial tree is needed for those two values. `sectionReader` prepares the shared interval tree only for multiple actual slices. Compare one full scan with repeated cuts on disjoint spans and verify equal extrema in source order.
- Coupling: The unit conversion feeds reach and projection in the same vertex pass. Owner selection affects triangle admission only. The shared origin must stay fixed even if selected faces exclude all vertices at the minimum. No inversion or solve is required.
- Numerical decisions: Use the caller's right-handed orthonormal basis. An exact positive Y axis permits a nonzero scaled Y component to pass through directly. Zero follows the full dot product to keep signed-zero behavior. Minima and maxima select represented heights without an exact predicate. Compare the dot product and millimetre conversion against independent projections.
- Approximation: The section law uses the captured binary64 coordinates. No fit or nearest-axis substitution applies. The earlier X-axis box case checked both bounds and middle area in a 46-case group on an earlier working tree. Geometry must compare oblique frames, selected witnesses and ordered findings after the fused pass.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned `IUpright` owns 3V scaled coordinates, V heights, one index copy and three copied axes. A usable chart adds a V-byte mask. Each new snapshot projects once. Later probes reuse it and the lazy triangle index without reading the input mesh or rerunning owner callbacks. Editing positions, topology, axes or the selected owner set requires another capture. The old reader remains independent. Material and mass play no role. Geometry must count first and later builds, compare undo against a fresh capture and exercise the no-chart branch through `AutoMovieGeometryMeshExtract.test.ts`. Historical selected results do not cover this change.

- satisfied: false

# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.prepareOutline

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryMeshExtract](../../../src/geometry/mesh/AutoMovieGeometryMeshExtract.ts) exposes [prepareOutline](../../../src/geometry/mesh/AutoMovieGeometryMeshExtract.ts) for repeated station lists on a fixed millimetre mesh, fixed frame and chosen axis. It projects each vertex relative to the frame origin. The returned function owns no station history for jump comparisons. Sparse triangles and a connected closed box use the same direction and gap options. [AutoMovieGeometryMeshExtract.test.ts, line 464](../../../src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts#L464) ran in an earlier Geometry suite. Empty probes and the revised face walk still need same-revision results.

`src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts#prepareOutline skips index build on single cut, handles extreme scale 1e160 and keeps edit/undo parity`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Project V vertices into V binary64 heights, reading exactly 3V source components in the preparation loop. A prepared empty probe returns before inspecting directions or asking for candidates. A direct empty `outline` bypasses this owner altogether. No source geometry or mass is rebuilt.
- Shape construction: `outlineWithHeights` shares one interpolated point per undirected edge. Use a packed key only when the square of the vertex count fits the safe integer range. Otherwise nested maps keep endpoint pairs distinct. `chain` consumes directed segments before [enclosure](../../../src/internal/mesh-section/encloseSectionChains.ts). Compare resulting loops with the direct mesh law and check closed and dangling components separately.
- Spatial queries: For n triangles the first single station reads 3n indices directly. A second reads 3n to prepare and 3h more for h interval hits. A later station reads only 3h. The [tree](../../../src/internal/mesh-section/prepareSectionTriangles.ts) has at most n nonempty nodes and excludes a subtree only by exact minima and maxima of stored heights. Its ordered hits preserve tied extremes. For n disjoint probes with one hit each this uses at most 9n index reads, below 3n² for repeated scans at n = 32 and 64.
- Coupling: One prepared normal and origin determine every height. Each request supplies its own chart directions, bridge and optional jump comparison. A preceding call cannot supply a neighbour for the current station list. No unknown needs iteration.
- Numerical decisions: Scalar comparisons use represented heights directly, without subtraction or an exact determinant. Three corner decisions identify the two crossing edges. Wide fractions rescale the endpoint differences. Check direct and indexed answers on the lower and upper endpoints, both windings and opposing extreme coordinates.
- Approximation: The projection is a binary64 dot product. The stored interval bounds introduce no extra rounding beyond those heights. Direct and indexed agreement alone cannot certify distances to the real plane. Geometry must also check crossings against analytic edges and the caller's gap limits. The earlier 46-case result predates these changes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The closure borrows mesh and frame under the documented fixed-input contract. It retains one height buffer, one weld distance and a lazily built tree. Empty probes do not count toward the second station. A multi-station first call builds the tree immediately. The first and all later indexed cuts reuse its original source ordinals. This reader has no writable refit or cross-request cache. Changing coordinates, indices, frame or axis requires preparing again. Changing directions or thresholds requires zero builds on an already indexed reader.

The public case records 3n, 3n + 3 and 3 additional index reads for three one-hit probes and compares fresh calculations after edit and undo. Geometry still needs independent node counts, empty-probe isolation and matching findings on the current revision.

- satisfied: false

# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.prepareUpright

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareUpright](../../../src/geometry/mesh/AutoMovieGeometryMeshExtract.ts) fixes `prepareAlong` to the ordered X, Y, Z basis. A horizontal cut therefore measures directions along Z and X in that order. Both a raw Recovery surface and a Human model can use this reader. Its selected view keeps the unrestricted floor. [AutoMovieGeometryMeshExtract.test.ts, line 79](../../../src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts#L79) covers referenced height, all three owners and independent contours. The earlier check predates the new capture loop.

`src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts#upright cuts use referenced height, all three owners and independent returned contours`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The Y-up wrapper builds no extra shape, height buffer or mass aggregate. The delegated conversion reads each of 3V source coordinates once. For each nonzero Y it skips three products and two additions relative to an identity-axis dot product. An absent owner chart requires zero callbacks.
- Shape construction: The wrapper preserves the triangle stream. `upright` reads bounds from referenced indices only. A stray vertex at Y = 99 must not set the crown. A selected triangle survives only when all three vertices qualify.
- Spatial queries: A station outside the half-open vertical span has zero visits. For interior stations the first distinct slice scans the mesh. A second miss builds the same exact height index for both selections. Ties follow source order. Compare middle cuts with the corresponding identity-frame outline and check extreme coordinates on the source edges.
- Coupling: The wrapper chooses a prescribed chart. Only the floor shifts station coordinates. Selection cannot change that chart and requires no independent projection or solve.
- Numerical decisions: Retain the full dot product for zero Y so the signs of the other zero products participate. The extrema reduction uses scalar comparisons only. No exact orientation predicate is invoked by the wrapper. Check both zero signs, the crown and the floor against direct Y projection.
- Approximation: Y is prescribed exactly. Scaling precedes subtraction of the common floor. The weld rule and explicit bridge apply only in the downstream cut. The historical 46-case pass on an earlier working tree includes isolation from caller edits. Geometry still needs the absent-chart, empty-station and repeated-read controls on this revision.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call captures one owned mesh via `prepareAlong`. The two selection modes share the projected heights and interval tree. Without owner charts their slots coincide. The public mutation case exercises independent returned contours and source edits. Compare initial, repeated, changed and restored cuts with fresh readers, including ordered flags. Geometry must still record the first preparation count and zero later rebuilds for retained data, appearance and mass edits. The reader has no module or input cache.

- satisfied: false

# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.projectParallelSections

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Triangle and quad faces intersect ascending parallel planes. The result is a union of foreground intervals on each transverse axis. Splitting a quad along 0–2 must agree with two explicit triangles.

Source and cases include [AutoMovieGeometryMeshExtract.projectParallelSections](../../../src/geometry/mesh/AutoMovieGeometryMeshExtract.ts), [projectParallelSections](../../../src/internal/mesh-building/projectParallelSections.ts) and [AutoMovieGeometryMeshExtract.test.ts, line 379](../../../src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts#L379) and [edge controls](../../../src/internal/mesh-building/projectParallelSections.test.ts).

The earlier record reports 46 cases in seven suites passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts#projectParallelSections matches outline across axes, splits quads on 0-2, bounds work on N and 2N cuts and refuses invalid inputs`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For n separated triangles the public comparison allows 20n coordinate reads at n=32 and 64. Independent full outlines exceed that bound. An empty cut list now skips coordinate loads and bins while retaining face validation. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Emit disjoint scalar intervals along both transverse axes. A full polygon chain and mesh reconstruction are unnecessary.
- Spatial queries: Bin every height by binary search using a relative midpoint. Compare each surviving triangle with exhaustive plane cuts at both exact extrema and check coincident edge interpolation.
- Coupling: Both projections share the cut fraction. The two scalar unions merge independently in sorted order.
- Numerical decisions: Check the half-open height rule and evaluate shared edges in the upward direction. Compare both axes against direct segment intersections, including an overflowing height difference and an upper endpoint exactly on a cut.
- Approximation: The piecewise-linear input defines the target. Check the wide difference fallback against independently scaled fractions and preserve touching interval endpoints.

The work comparison for `projectParallelSections` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One vertex bin table serves all cuts in this call. Changing the axis, coordinates or cut list requires new bins. Compare restored projections with fresh outlines, including disjoint spans, empty cuts and malformed faces. Current evidence does not establish the full reuse and invalidation comparison for `projectParallelSections`.

- satisfied: false
