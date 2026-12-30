# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.measureThickness

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The former fold path read a panel id for every triangle even when no fabric could override the base. The current loop reads panel ids only if the override table has entries. The ply means and maximum still need a matched comparison.

[measureGarmentThickness.ts](../../src/internal/garment-cut/measureGarmentThickness.ts) reports full triangle thickness in draw order, its maximum and optional ply means. A uniform sheet can use the base alone. Two charts sharing a sewn particle may still have different plies or fabrics. Physics and finishing need these local lengths independently of mass. [AutoMovieGeometryGarment.test.ts](../../src/model/AutoMovieGeometryGarment.test.ts) covers both configurations. The earlier 28-case selection predates the current arithmetic and read controls.

[measureThickness](../../src/model/AutoMovieGeometryGarment.ts) and the [public case](../../src/model/AutoMovieGeometryGarment.test.ts#L14) have no current run. Earlier observations apply only to the revisions cited.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: An empty index array returns the base immediately. A uniform fabric without plies needs no face table. With plies the loop makes three corner reads per triangle and writes one stack. There are no shape builds or mass sums.
- Shape construction: Thickness belongs to the existing draw triangle. No face is split or joined.
- Spatial queries: The first indexed row selects the panel. There is no point search, candidate pruning or tie.
- Coupling: A linear ply field takes its centroid value at the arithmetic mean of the three corners. The same pass computes the product with fabric thickness and the maximum.
- Numerical decisions: An overflowing three-term sum is recomputed in quarter units before restoring the mean. A product can still overflow. The public tests specify a representable half-maximum mean and a genuinely overflowing thickness. No sign predicate applies.
- Approximation: The centroid law is evaluated directly. An average thickness cannot replace local values when a contact reads the face table.

The public triangle-order, bent-rim and 8/16-face cases specify per-face values and 3F ply reads for F faces. Compare with a direct independent table and a separate maximum scan. Geometry lacks current results for scale, empty cuts and overflow.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The override map exists only for the call. A first departure from the base allocates the face array. A uniform sheet avoids F face entries and the maximum needs no second traversal. Check fabric and ply edits separately, undo both and compare with fresh output. Current controls have no paired allocation or consumer counts.

For F triangles with plies but no material override, require zero indexed panel-name reads instead of F and exactly 3F ply reads. With overrides the first vertex identifies the panel. A matching material can leave the face table absent.

- satisfied: false

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.heldParticles

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Repeated depth holds on one opening formerly projected each row against the same chart runs again. Distances are now shared per opening and draw vertex while each hold still applies its own depth and priority.

[heldGarmentParticles.ts](../../src/internal/garment-cut/heldGarmentParticles.ts) maps a named opening to both ends of each rim segment. A depth additionally selects particles on the matching flat panel or opening lip. It preserves first encounter order, gives the rim priority over a later band and lets a later eligible band supply the hold. The public controls in [AutoMovieGeometryGarment.test.ts](../../src/model/AutoMovieGeometryGarment.test.ts) cover a rim alone and a depth band. The shared projection has no current run.

[heldParticles](../../src/model/AutoMovieGeometryGarment.ts) and the [public case](../../src/model/AutoMovieGeometryGarment.test.ts#L74) have no current run. Earlier observations apply only to the revisions cited.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: No holds return immediately. Rim-only requests skip panel edges and flat coordinates. A depth request indexes rows only for panels with matching segments. No mesh construction or mass summation is needed.
- Shape construction: A held point identifies a sewn particle. The operation creates no new vertex, face or seam.
- Spatial queries: [heldGarmentParticles.ts](../../src/internal/garment-cut/heldGarmentParticles.ts) prepares the matching segments of one panel and opening at the first eligible row. Each segment is a triangle with a repeated endpoint. [buildRayHierarchy.ts](../../src/internal/spatial-search/buildRayHierarchy.ts) keeps a linear leaf for one probe. [prepareNearestSurfaceSearch.ts](../../src/internal/surface-tree/prepareNearestSurfaceSearch.ts) rejects boxes outside the deepest band and resolves equal candidates by original ordinal. Compare its witnesses to independent clamped projections at the rim, on a collapsed edge and beside two equally close runs.
- Coupling: Band assignment uses flat coordinates before cloth dynamics. A particle on a previously held rim skips distance work without losing its priority.
- Numerical decisions: The outer threshold is an inclusive search radius. Repeated holds retain the winning segment's [exact squared distance](../../src/internal/triangle-geometry/exactTriangleWitness.ts) for [rational comparison](../../src/internal/surface-tree/withinSurfaceRadius.ts) against each depth. This separates membership from the rounded reported offset. Public inputs span 1e-180 to 1e180. A direct mixed-scale comparison at both neighbors of equality remains unobserved.
- Approximation: These are polygonal chart distances. No interpolation of a moving cloth or fitted offset is used.

R rows and S segments can require RS primitive visits in a full scan. A disjoint root must require no segment projection. A repeated band may need one extra exact witness per accepted row, independent of the number of holds. The public 8/16-hold case counts rim name reads. It does not bound the depth path's point reads or verify every endpoint tie. Geometry needs those controls and current results.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One topology pass indexes requested rim names. Reusing each name bucket avoids scanning every rim per hold. The indexed runs and panel rows are local. Separate holds read the retained distance and apply their own threshold. Compare repeated opening names, a changed depth and restoration with a direct ordered scan. The earlier focused run on an earlier working tree cannot establish the current nearest-query work.

For H depth requests on one opening and R eligible rows against S runs, perform at most R nearest searches instead of H times R and prepare each demanded run set once. Count the retained exact witnesses separately from traversal. H times R threshold decisions can remain. A single band needs no distance map.

- satisfied: false

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.install

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[installCut.ts](../../src/internal/garment-cut/installCut.ts) registers [CUT_QUERY.ts](../../src/internal/garment-cut/CUT_QUERY.ts) with the supplied registry. Its returned function removes the declaration tag and id and sends the remaining garment and wearer sections to the request context. The `garment.draft` service receives [cutGarment.ts](../../src/internal/garment-cut/cutGarment.ts) as its implementation. Standalone pattern reads and dressing requests share this query. [AutoMovieGeometryGarment.test.ts](../../src/model/AutoMovieGeometryGarment.test.ts) supplies a single-sheet request. A refused pattern through registration still lacks current proof.

[install](../../src/model/AutoMovieGeometryGarment.ts) and the [public case](../../src/model/AutoMovieGeometryGarment.test.ts#L263) have no current run. Earlier observations apply only to the revisions cited.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Installation requests zero drafts. A call needs one registered dispatch, with execution subject to Compiler reuse. The garment's sewing and material declarations govern mesh and mass work.
- Shape construction: [cutGarment.ts](../../src/internal/garment-cut/cutGarment.ts) owns drafted outlines, seam admission and the optional sewn topology. [installCut.ts](../../src/internal/garment-cut/installCut.ts) passes through successful and partial cuts with their findings.
- Spatial queries: Registration performs no spatial search. Outline and site queries belong to the invoked cut. Count their preparations on a sewn request and require none for registration alone.
- Coupling: Compiler tracks the input and service dependency. Geometry does not run a cloth solve or infer a wearer section from an unrelated pattern.
- Numerical decisions: [cutGarment.test.ts](../../src/internal/garment-cut/cutGarment.test.ts) specifies authored limit order and preservation of other seams when one cannot fit. The registry must deliver those same findings and partial value. No new numeric comparison occurs at dispatch.
- Approximation: Dispatch adds no fitting error. Curved outlines and seam sampling still require comparison to their declared laws in the drafted result.

[cutNearest.ts](../../src/internal/garment-cut/cutNearest.ts) now accumulates run length while choosing its best segment. [garmentSegmentShare.ts](../../src/internal/garment-cut/garmentSegmentShare.ts) projects in scaled units. For S segments on a run, at most one station lookup follows the S projections instead of a separate length scan and up to S station walks. Require the same corner snaps and first-run ties on an independently measured cut.

The public registration case expects one registration and zero drafts until a request. The earlier selection on an earlier working tree included valid cuts only. Geometry needs an identical refused input through direct and registered paths, the ordered findings and matched draft counts.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader captures only the registered call. Geometry creates no cross-request store. Reusing an unchanged or restored pattern depends on the registry and the sections it reads. The public forwarding stub executes each request and cannot establish Compiler hits. Check an edited section, an unread field and undo using the actual registered consumer.

The `sectionNames` alias delegates to [collectSectionNames.ts](../../src/internal/garment-cut/collectSectionNames.ts). [expandGarmentGroups.ts](../../src/internal/garment-cut/expandGarmentGroups.ts) expands references before chart binding. [GarmentPlacement](../../src/model/AutoMovieGeometryGarmentPlacement.ts) forwards [prepareGarmentRing.ts](../../src/internal/garment-wear/prepareGarmentRing.ts), [frameGarmentPart.ts](../../src/internal/garment-wear/frameGarmentPart.ts), [placeGarment.ts](../../src/internal/garment-wear/placeGarment.ts) and [wrapGarment.ts](../../src/internal/garment-wear/wrapGarment.ts). A placement prepares only referenced panels and one part frame per distinct requested ring. [prepareGarmentRing.ts](../../src/internal/garment-wear/prepareGarmentRing.ts) searches cumulative stations by binary subdivision and stops at the first usable transverse direction. If the front and all section offsets are parallel, the least aligned axis completes the basis. Compare directly transformed vertices and wrapped sections with [placeGarment.test.ts](../../src/internal/garment-wear/placeGarment.test.ts) and [wrapGarment.test.ts](../../src/internal/garment-wear/wrapGarment.test.ts). The new paths lack measured work and pose error.

- satisfied: false

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.coarsen

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[coarsenGarment.ts](../../src/internal/garment-cut/coarsenGarment.ts) resews the original chart, seams, overlays, folds, closures and finishes at the requested spacing. It replaces panel spacing overrides, places sites and refuses an unavailable topology, a mesh without a particle reduction or a lost opening. A flat sheet and a sewn sleeve require different boundary transfers. [coarsenGarment.test.ts](../../src/internal/garment-cut/coarsenGarment.test.ts) describes both. Physics owns the subsequent solve. No current run covers the revised transfers.

[coarsen](../../src/model/AutoMovieGeometryGarment.ts) and the [public case](../../src/model/AutoMovieGeometryGarment.test.ts#L263) have no current run. Earlier observations apply only to the revisions cited.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A pattern without sewn cloth is refused before construction. One candidate topology and its particle masses are needed to decide reduction. Only an accepted candidate requests the two transfer maps.
- Shape construction: [sewPanels.ts](../../src/internal/garment-cut/sewPanels.ts) reconstructs the mesh at the new spacing. A surviving opening requires at least three rim particles. Sorted name sets are now JSON arrays so a name containing spaces cannot alias several separate names. The public width cases require fewer indices and fewer particles.
- Spatial queries: [placeGarmentParticles.ts](../../src/internal/garment-cut/placeGarmentParticles.ts) separates face and outline candidates by panel and retains their source order. [buildRayHierarchy.ts](../../src/internal/spatial-search/buildRayHierarchy.ts) keeps a single leaf for a single probe. Multiple probes share the candidate tree. Edges enter as triangles with a repeated endpoint. [prepareNearestSurfaceSearch.ts](../../src/internal/surface-tree/prepareNearestSurfaceSearch.ts) uses [surfaceBoxDistance.ts](../../src/internal/surface-tree/surfaceBoxDistance.ts) for pruning and [exactTriangleWitness.ts](../../src/internal/triangle-geometry/exactTriangleWitness.ts) for ambiguous ordering. An exact tie selects the earliest original candidate. Check the projected point and barycentric weights against a full exact scan including a folded seam and two equal sides.
- Coupling: Both directions average the contributions of each sewn particle's chart copies. The transfer preserves boundary roles without coupling the coarse and full dynamics.
- Numerical decisions: [coarsenGarment.test.ts](../../src/internal/garment-cut/coarsenGarment.test.ts) specifies normalized weights and total mass agreement within 1e-12, a straight chart error below 1e-9, and refusal of equal spacing and closed openings. Check the new name encoding and extreme-scale boundary shares independently.
- Approximation: The curved hem control bounds displacement by the parabola's second derivative times squared chord span divided by eight. This chart bound cannot establish deformed cloth error. Physics needs a matched full and coarse solve at its consumer tolerance.

[AutoMovieGeometryGarment.test.ts](../../src/model/AutoMovieGeometryGarment.test.ts) calls coarsening at widths 1, 2 and 1 and compares fresh transfers. The earlier 28-case run on an earlier working tree predates the shared outlines. Geometry lacks current face and candidate counts and equal-error verification with Physics.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The two transfers now share one outline per topology. With F full and C coarse faces, finding boundary sides visits 3(F + C) directed edges in place of 6(F + C). Membership is built directly from endpoint pairs. Face lists, side lists and particle weights remain local to each transfer. Check unchanged ordinals, results and refusal order after spacing edits and undo. The directed-edge bound has no observed count.

[cutNear.ts](../../src/internal/garment-cut/cutNear.ts) now supplies the same panel tolerance to sewing and site placement. An absent density is refused before sewing. [createMeshEdgeKey.ts](../../src/internal/mesh-topology/physicalMeshPartition/createMeshEdgeKey.ts) preserves directed pairs even above the safe numeric product limit. Each direction builds one query per demanded panel and boundary role. A panel with no interior probes builds no face tree. For V probes and F target faces, the full scan can visit VF triangles. A split whose opposite child has a strictly greater minimum distance than the winning witness must skip that child's entire span. Overlapping bounds can still require all F candidates. Count builds, node visits, primitive and exact tests at equal accuracy, including a spacing edit and undo. Missing candidate geometry is a spacing refusal.

- satisfied: false

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.prepareFinish

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[finishGarments.ts](../../src/internal/garment-finish/finishGarments.ts) prepares one display surface per layer. [prepareGarmentDrawing.ts](../../src/internal/garment-finish/prepareGarmentDrawing.ts) subdivides solved faces and reassigns sites. [prepareGarmentLips.ts](../../src/internal/garment-finish/prepareGarmentLips.ts) closes free edges to the stated thickness. `place` coordinates the layers and `shade` combines seam normals. A single sheet and overlapping garments use the same callbacks. The solved cloth remains the source of physical contacts. Current evidence is missing for coordinate-only edits through the refitted hierarchy.

[prepareFinish](../../src/model/AutoMovieGeometryGarment.ts) and the [public case](../../src/model/AutoMovieGeometryGarment.test.ts#L263) have no current run. Earlier observations apply only to the revisions cited.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Preparation fixes stencils, lip indices, chart coordinates and seam groups. No new mass table is needed. With no added drawing points the separation pass is absent. Zero bending bypasses the tree.
- Shape construction: The solved particle prefix stays fixed. Added vertices follow subdivided faces and lips. [finishGarments.test.ts](../../src/internal/garment-finish/finishGarments.test.ts) checks sewn charts, moved closure stops, thickness at both edge endpoints and unchanged solved points.
- Spatial queries: [partGarmentDrawings.ts](../../src/internal/garment-finish/partGarmentDrawings.ts) expands each point box by half thickness plus its displacement and each face box by the largest corner radius. [upperSum.ts](../../src/internal/shape-separation/upperSum.ts) in `src/internal/shape-separation` rounds the sums outward, with negation for lower bounds. Only disjoint boxes are discarded before the local projection. Surviving point ordinals are sorted per face so a refit cannot reorder corrections.
- Coupling: [limitGarmentBends.ts](../../src/internal/garment-finish/limitGarmentBends.ts) projects movable offsets onto separation constraints and limits them to their original displacement balls. Later corrections can invalidate earlier pairs. One sweep per binary place between the largest bend and working resolution bounds the iterative work. The separate residual pass decides acceptance. If a pair still misses, only its connected component contracts. With residual b + s(d - b), b ≤ 0 at the solved positions and d above tolerance at full bend, s = (tolerance / 2 - b) / (d - b) leaves half the tolerance as slack. The smallest such factor satisfies every pair in that component in real arithmetic. If rounding defeats the bound, that component returns to its solved positions.
- Numerical decisions: [prepareGarmentWitness.ts](../../src/internal/garment-finish/prepareGarmentWitness.ts) checks the squared distance against a projection error bound. Near a decision boundary it uses an exact triangle witness, compares the rational residual to the radius and subtracts the affine point on the same grid before rounding the direction. Compare exact-call counts, edge incidence, zero distances and both layer orders against exhaustive projection. The arithmetic at final output coordinates still needs independent error measurement.
- Approximation: The lip tolerance controls the round edge. Subdivision levels govern the interior. [finishGarments.test.ts](../../src/internal/garment-finish/finishGarments.test.ts) covers a cylinder, a flat sheet, edge sag and two crossing layers. A consumer error bound for arbitrary curved surfaces remains open.

[AutoMovieGeometryGarment.test.ts](../../src/model/AutoMovieGeometryGarment.test.ts) compares prepared and fresh placement and shading through z values 0, 0.25 and 0. Its topology getter cannot detect a recreated point tree. Geometry needs separate build, node and projection counts, a uniform mesh of equal error and a joint Render comparison. No current run verifies this change.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Previously every bent pose rebuilt `buildFastWindingBvh`. The prepared callback now retains the first partition, vertex boxes and node boxes, updates the coordinates and refits leaves and parents bottom-up. For P bent poses of a fixed topology, this requires one build rather than P, plus P bound updates and candidate sorting. The same preparation also reuses position, displacement, radii, candidate and constraint storage. A solved-only pair is rejected before projection. A fresh preparation starts without a tree. Count the retained buffers and sorting work, compare edit and undo positions and normals with fresh and exhaustive evaluation, and verify unchanged source ordinals. The earlier selection on an earlier working tree predates this implementation.

`prepareFinish` must keep the input particle prefix, face ordinals and all separate layer frames while refitting the drawing. Inspect both first and repeated probes after a coordinate-only change. The public result comparison alone does not expose a repeated hierarchy construction.

- satisfied: false

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.resolveSite

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A single stop now tests the supplied list directly. Several stops can use one set. Reverse order still selects the last matching declaration.

[resolveGarmentSite.ts](../../src/internal/garment-cut/resolveGarmentSite.ts) chooses the last declared face stop whose closure is fastened. It replaces the particle triplet, weights and tangent together. A mouth, a face without stops and a face without a matching closure retain their base place. [readGarmentSite.ts](../../src/internal/garment-cut/readGarmentSite.ts) applies this decision for direct frame reads and attached solids. The current implementation has no verified suite result.

[resolveSite](../../src/model/AutoMovieGeometryGarment.ts) and the [public case](../../src/model/AutoMovieGeometryGarment.test.ts#L212) have no current run. Earlier observations apply only to the revisions cited.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the closure ids and site stops are needed. A mouth or absent stop list skips closure indexing. No position read, shape construction or mass aggregation occurs.
- Shape construction: The returned site selects existing face data without creating new vertices.
- Spatial queries: Closure membership is a name query. Reverse declaration order settles multiple matches independently of the input order of fastened ids.
- Coupling: The selected triplet, barycentric coordinates and along direction must come from the same stop. Other frame conventions remain those of the base site.
- Numerical decisions: The selection is discrete. No sign predicate, tolerance or solver decides closure membership.
- Approximation: No intermediate site is interpolated. Compare the complete active site with the final matching declaration.

[AutoMovieGeometryGarment.test.ts](../../src/model/AutoMovieGeometryGarment.test.ts) specifies the last shut stop through four closure selections. The earlier 28-case selection predates the current resolver. Geometry still needs current exact output and work comparisons.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

For multiple stops the direct path converts a provided list to one set for the probes. [placeGarmentSolids.ts](../../src/internal/garment-cut/placeGarmentSolids.ts) can supply a set shared across sites. For F closures and S stops, construction visits F ids and lookup probes at most S stops, versus up to F times S comparisons with repeated scans. Compare cold preparation, a single stop, changed closures and undo. A benefit for a single lookup is unmeasured.

An empty array, a missing closure and a supplied set are separate cases. Check hit order with two names supplied in opposite order and retain the base reference when neither closes.

- satisfied: false

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.readSite

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The mouth pass now reuses the measured edge length and skips the adjacent-face calculation for an absent neighbor. A zero-length rim and a collapsed face must still return null.

[readGarmentSite.ts](../../src/internal/garment-cut/readGarmentSite.ts) resolves a closure before calling the particle reader. A face uses its selected triangle, side and tangent. A mouth uses the rim and any adjacent third corners. An unavailable direction gives null. A shut mouth with a usable adjacent-face direction can still have a frame. The existing collapse control in [AutoMovieGeometryGarment.test.ts](../../src/model/AutoMovieGeometryGarment.test.ts) covers coincident points. A collinear fold and its recovery lack current results.

[readSite](../../src/model/AutoMovieGeometryGarment.ts) and the [public case](../../src/model/AutoMovieGeometryGarment.test.ts#L182) have no current run. Earlier observations apply only to the revisions cited.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A face needs three position calls. A mouth needs one per rim entry and one per non-null adjacent corner. Other particles, mesh builds and mass sums are unnecessary.
- Shape construction: The frame follows existing cloth. Face position uses two edge offsets from the first point. The mouth accumulates length-weighted edge midpoints and vector area.
- Spatial queries: Particle indices supply all witnesses directly. There is no nearest-face search or culling hierarchy.
- Coupling: The mouth uses the negative area direction when open. If neighboring faces cover more than the rim encloses and the away vector exceeds half the perimeter, it uses that vector. The first usable projected radial direction sets the remaining axis.
- Numerical decisions: [garmentProductScale.ts](../../src/internal/garment-cut/garmentProductScale.ts) changes units before cross products and first moments, then restores position in metres. A vanishing normal or tangent prevents a face frame. The public scale range from 1e-180 to 1e307 does not certify signs near collinearity.
- Approximation: The orientation is calculated from current particles. Compare the final rotation including twist and the centroid in the same local frame against independent chart and chord calculations.

The public site and rim controls predate a same-revision consumer pass. Geometry needs independent comparisons of open, shut, collapsed and restored mouths, collinear faces and exact particle call counts. The earlier selection on an earlier working tree is historical only.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The active particle lists are read into local arrays before scaling. The rim pass accumulates area, centroid and closure direction together. For N rim entries it computes N chord lengths instead of recomputing them for each endpoint. [placeGarmentSolids.ts](../../src/internal/garment-cut/placeGarmentSolids.ts) shares the resulting frame only within one placement. Compare frame and null results through closure and coordinate edits and undo. No current count proves this bound.

Check tiny and large coordinate units independently of the storage scale. For an N-edge rim with no adjacent faces the target is N measured lengths and zero projections of third vertices.

- satisfied: false

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.rimWeights

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[rimWeights.ts](../../src/internal/garment-cut/rimWeights.ts) gives each vertex half of both incident chord lengths divided by perimeter. The rule handles unequal sampling and a two-point loop. Empty input returns an empty list and coincident points use equal weights. [AutoMovieGeometryGarment.test.ts](../../src/model/AutoMovieGeometryGarment.test.ts) covers empty and extreme rims. The zero-perimeter fallback has no current independent result.

[rimWeights](../../src/model/AutoMovieGeometryGarment.ts) and the [public case](../../src/model/AutoMovieGeometryGarment.test.ts#L182) have no current run. Earlier observations apply only to the revisions cited.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One weight per supplied point is requested. The empty case avoids the chord array. There are no geometry builds or mass sums.
- Shape construction: The closed edge from last to first contributes once. Weights describe the original polygon without resampling it.
- Spatial queries: The two neighbors are known by cyclic order. No surface index, tie search or pruning is involved.
- Coupling: The total perimeter normalizes every incident pair. Compare the weighted vertex sum with a direct sum of edge midpoints weighted by their lengths.
- Numerical decisions: If doubling the perimeter risks overflow, the implementation retries once after scaling coordinates by 2^-600. A zero perimeter returns 1/N. The public controls include opposite maximum coordinates. No exact predicate is used.
- Approximation: The weight rule integrates the piecewise linear rim directly. Independent controls must check normalization and the resulting centroid after any scaling.

The public tests specify two point reads per vertex on the ordinary path and scales from 1e-180 through 1e307. Geometry needs current results for the fallback, repeated vertices and a collapsed loop. The previous selection on an earlier working tree predates this path.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation stores N chords for reuse by both neighboring weights instead of measuring 2N chords. The scaled retry adds N more distances and one scaled point list. Compare both paths with directly normalized chords after moving one point and restoring it. The crossover and peak storage remain unmeasured.

A repeated input point has a zero incident chord. Compare the two adjacent weights, their sum and the degenerate-perimeter branch independently of the center computed by [readGarmentSite.ts](../../src/internal/garment-cut/readGarmentSite.ts).

- satisfied: false

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.namePart

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[namePart](../../src/model/AutoMovieGeometryGarment.ts) uses [nameGarmentPart.ts](../../src/internal/garment-cut/nameGarmentPart.ts) to assign identifiers to cloth and solid forms. [placeGarmentSolids.ts](../../src/internal/garment-cut/placeGarmentSolids.ts) uses the first form's name for the layer-scoped material as well. Dressing and placement must agree on these keys.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the name is requested. No site lookup, geometry instantiation, material construction or mass aggregation is needed to format it.
- Shape construction: An absent solid names the cloth. Form zero uses the unsuffixed solid path. Successive forms append their ordinal. This creates no new faces.
- Spatial queries: The form ordinal selects the identifier. No geometric proximity or chart query participates.
- Coupling: The same layer and solid names must refer to the first form and its material across rendering and diagnostics. Other layers need separate material names.
- Numerical decisions: Compare `layer.a`, `layer.a/button` and `layer.a/button.1` literally. A zero ordinal must coincide with an omitted ordinal. Check names containing delimiters under the caller's naming rules.
- Approximation: There is no geometric approximation. Check that skipped folded hosts leave the expected surviving ids in their original order.

[AutoMovieGeometryGarment.test.ts](../../src/model/AutoMovieGeometryGarment.test.ts#L212) exercises cloth and form naming alongside placement. The prior CI record was for the earlier suite. The earlier selection recorded 28 passes on an earlier working tree. No run covers this working tree.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Formatting depends only on three inputs and has no reusable spatial preparation. For N emitted forms expect N part identifiers and at most one material id per solid. Geometry needs a current comparison with the names on placed solids after inserting and removing a form.

- satisfied: false

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.placeSolids

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Placement now delays fastener indexing until a referenced face has closure stops. A missing or folded host is remembered as a null frame for later solids on that host.

[placeGarmentSolids.ts](../../src/internal/garment-cut/placeGarmentSolids.ts) maps a named site to its active cloth frame and composes each attached form with it. The result includes one carrier per emitted part and layer-scoped material names. A missing or folded site contributes nothing. Separate forms on a common button and solids on different sites need the same carrier convention. [AutoMovieGeometryGarment.test.ts](../../src/model/AutoMovieGeometryGarment.test.ts) exercises shared closures and a collapsed site. No current run verifies all composed transforms.

[placeSolids](../../src/model/AutoMovieGeometryGarment.ts) and the [public case](../../src/model/AutoMovieGeometryGarment.test.ts#L212) have no current run. Earlier observations apply only to the revisions cited.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: No solids or no site table yields empty arrays. The first resolved site needing coordinates triggers the reverse particle table. Existing geometry is forwarded with zero shape builds and zero mass sums.
- Shape construction: [nameGarmentPart.ts](../../src/internal/garment-cut/nameGarmentPart.ts) derives part and material ids. Each valid form preserves its geometry and gets its own rigid placement. A rejected site contributes neither geometry nor a material.
- Spatial queries: A first-entry map resolves each site name. The reverse particle table selects a draw row for each sewn particle. No nearest-point search chooses a carrier.
- Coupling: [readGarmentSite.ts](../../src/internal/garment-cut/readGarmentSite.ts) selects the active stop before frame evaluation. [compose.ts](../../src/internal/rigid-transforms/transform/compose.ts) combines the cloth frame and the local transform. Carrier position stays at the cloth frame origin even when the form has an offset.
- Numerical decisions: The public case requires nine scalar coordinates for 8 or 16 solids sharing a face. [cutGarment.test.ts](../../src/internal/garment-cut/cutGarment.test.ts) in the garment-cut directory checks an offset and turn on bent cloth. Verify material order and null-frame omission together with those coordinates.
- Approximation: No fit is introduced. Compare final positions and rotations with direct frame composition after a fastener change and its reversal.

The earlier 28-case run on an earlier working tree predates the current site, transform and placement code. Geometry needs paired controls for separate and shared hosts, including folded and absent sites, and consumer checks on the same revision.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call creates at most one shared closure set and keeps successful and null frames by host name. For S solids on one triangular face, the expected coordinate count is nine instead of 9S, plus a single reverse table and S lookups. Count the first request and later placement calls separately. Coordinate or fastener edits start with fresh frames. The restored carrier list, parts and materials require independent comparison.

[placeGarmentSolids.ts](../../src/internal/garment-cut/placeGarmentSolids.ts) names every accepted form through [nameGarmentPart.ts](../../src/internal/garment-cut/nameGarmentPart.ts). Compare the per-layer materials and form order when a missing host precedes a valid one. A call with no relevant stops must build zero closure sets.

- satisfied: false

