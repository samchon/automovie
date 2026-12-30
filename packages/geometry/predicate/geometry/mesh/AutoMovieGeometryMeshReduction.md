# src/geometry/mesh/AutoMovieGeometryMeshReduction.ts#AutoMovieGeometryMeshReduction.certify

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryMeshReduction.certify](../../../src/geometry/mesh/AutoMovieGeometryMeshReduction.ts), through [certifyReducedMesh.ts](../../../src/internal/mesh-reduction/certifyReducedMesh.ts), checks a supplied compact vertex map and faces against their source in both directions. Geometry reports locks, bounds, normal deviation, subdivision count and the first refusal independently of the camera.

[AutoMovieGeometryMeshReduction.test.ts](../../../src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts) covers holes hidden by duplicate faces, changed diagonals, missing border strips and translated planes. Compare against an exhaustive face walk including tied normals.

The current changes remain unverified. Independent controls and affected consumer suites remain unverified for this page.

The public reader borrows ordinary arrays and converts each other source buffer once for the digest, locks and both passes. Changing getters on a borrowed ordinary array remain outside this snapshot. An identical ordered index stream shares the source surface and returns zero without a second normal pass. An upward-rounded nearest distance above a representable budget proves that the queried corner itself misses, so certification stops with an infinite bound instead of subdividing.

Related assertions appear in `src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts#prunes reduction witnesses in both directions despite opposing face order` and `src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts#certify keeps plain-array and Float64Array digests identical and avoids plain Array.from copies`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: collectLockedVertices and the content digest precede surface preparation. A matching ordered triangle avoids every nearest probe. A different ordinal can still reuse the face found for the first corner when all three vertices coincide. A missing locked vertex stops both directional passes. No mesh generation or mass calculation occurs.
- Shape construction: Single-face convex coverage precedes [projected polygon subtraction](../../../src/internal/mesh-reduction/measureProjectedCover.ts), an edge-length bound and midpoint recursion. A projected cover lifts along one coordinate. Its plane discrepancy is affine on each convex fragment, so the largest absolute vertex discrepancy bounds that entire fragment. Test that an uncovered strip cannot be erased by an area cutoff or overlapping masks.
- Spatial queries: boxDistanceSquared rounds gaps, squares and sums down at branches and leaves. Count branch visits, surviving leaf faces and additional cross-face probes. A matching ordered stream can use zero tree visits. Compare against n squared pair checks on separated n-face strips and record ties in traversal order.
- Coupling: Forward failure stops the reverse pass. One candidate face must cover all three corners for the convex shortcut. The Lipschitz bound adds two thirds of the longest edge before subdivision to depth five.
- Numerical decisions: prepareReductionSurface resolves uncertain normal minors on a common integer grid. A determinant barely above the sign filter can still lose most of its direction in subtraction. [prepareReductionSurface](../../../src/internal/mesh-reduction/prepareReductionSurface.ts) requires a finite normal length in the normal range and a surviving minor at least half the largest product magnitude before accepting the floating result. Homogeneous integer clipping preserves intersection signs without rounding intermediate vertices. [exactTriangleWitness](../../../src/internal/triangle-geometry/exactTriangleWitness.ts) orders surviving distances by rational squares and face ordinal. The upper square root is taken in distance units, so a positive subnormal distance cannot pass as exact contact. Count these fallbacks against independently exact near-degenerate controls.
- Approximation: Check every returned bound on both original surfaces. Beyond 256 fragments the cover attempt yields to the distance bound and subdivision. Midpoint rounding consumes part of the allowance. The cross length and dot give the normal angle through atan2. Compare a sliver, a hole and a tilted replacement with independent witnesses.

The [internal certification cases](../../../src/internal/mesh-reduction/certifyReducedMesh.test.ts) exercise witness traversal. Independent sliver and subnormal controls and the cost of exact arithmetic on overlapping trees remain open.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One request prepares each surface once and builds at most one tree per side on a hint miss. Grid buffers are reused across exact witnesses, with the integer scale chosen per query. The nearest walk stores the downward box bound beside each scheduled node and compares it with the latest incumbent on entry. A parent passes all three corner witnesses to its children. Each split therefore adds at most three midpoint searches instead of up to twelve child-corner searches. Cross-face probes and exact arithmetic still count toward total work. A topology, lock or coordinate edit needs a fresh certificate. Check restored digest, source ordinals, error bounds and ordered refusal against a direct run.

- satisfied: false

# src/geometry/mesh/AutoMovieGeometryMeshReduction.ts#AutoMovieGeometryMeshReduction.certifyProjectedError

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryMeshReduction.certifyProjectedError](../../../src/geometry/mesh/AutoMovieGeometryMeshReduction.ts), through [certifyProjectedMeshError.ts](../../../src/internal/mesh-reduction/certifyProjectedMeshError.ts), decides whether a geometric certificate supports a particular perspective or orthographic view. Exact requests, silhouette changes, shading excess and missing depth can require full geometry.

[AutoMovieGeometryMeshReduction.test.ts](../../../src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts) covers near, far and telephoto views, deformation and lens margins. Compare very large equal lateral extent and depth with an independent projection bound.

Related assertions appear in `src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts#certifyProjectedError refuses extreme focal lengths and NaN view inputs` and `src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts#certifies geometric and projected mesh reduction separately with locked seams, flat zero-refinement, and unprofitable bypass (#8133)`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only scalar certificate and camera data are needed. For q views perform q bound evaluations and zero additional shape, mass or tree builds instead of q geometric certifications.
- Shape construction: The result selects an existing representation. It creates no faces.
- Spatial queries: Projection needs depth and lateral extents, with no per-face traversal or witness selection.
- Coupling: Add deformation before projection and lens error after combining both image axes. Orthographic bounds omit depth. Perspective uses absolute focal length times error over depth times one plus extent over depth.
- Numerical decisions: The old squared reciprocal could vanish near depth 1e200. Step positive quotients, products and sums upward, preserve exact zero factors, and widen the radial hypot by its three-ulp allowance. Check budget equality and the ordered reason on refusal.
- Approximation: Compare both axes and radial error with direct rational bounds and projected displaced points. A conservative excess or unknown view falls back to the source. Pixel tolerance cannot override silhouette or normal requirements.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Retain the supplied geometric certificate across camera changes. Vary one focal length, restore it and compare all reported fields, including the reason, with a new view decision.

- satisfied: false

# src/geometry/mesh/AutoMovieGeometryMeshReduction.ts#AutoMovieGeometryMeshReduction.reduce

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryMeshReduction.reduce](../../../src/geometry/mesh/AutoMovieGeometryMeshReduction.ts), through [reduceMesh.ts](../../../src/internal/mesh-reduction/reduceMesh.ts), selects source vertices and replacement connectivity under a source-vertex error budget. The public compactReduced step retains source order for both open sheets and closed meshes.

[AutoMovieGeometryMeshReduction.test.ts](../../../src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts) includes the local-collapse ranking control. The earlier seven-suite selection passed 46 cases.

Related assertions appear in `src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts#reduce bounds collapse coordinate reads across N and 2N sheets and matches fresh across edit and undo` and `src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts#no source vertex lies farther from the reduced surface than the error`. `src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts#reduce ranks only local collapses across %i disjoint panels` counts coordinate reads for eight and sixteen panels.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A plain reduction builds one candidate and no digest, certification trees or mass totals. Rank incident changes without rescoring unrelated stars.
- Shape construction: Preserve open and nonmanifold edges. Compare the retained source ordinals, directed edge pairing and hole fill against the original sheet and a closed solid. Count faces before and after.
- Spatial queries: For n independent four-triangle panels the recorded control permits 1 + 4n reads at the isolated coordinate. Full reranking took 145 and 545 reads for 8 and 16 panels. Compare identical removals before crediting that saving.
- Coupling: Quadrics rank candidate collapses. The acceptance pass remembers the first covering replacement and its squared distance for each removed point. Committing the replacement resumes at the following face instead of repeating the successful prefix. Local stars supply the affected faces and removed witnesses. Ear filling handles a hole a single neighbour cannot cover.
- Numerical decisions: Directed edge identities use createMeshEdgeKey, which changes representation before count squared exceeds integer precision. [Surface distance filtering](../../../src/internal/surface-tree/surfaceProjectionError.ts) defers a threshold overlap to the rational witness. Compare near-collinear ears, tiny radii and fixed-order ties with an exhaustive projection.
- Approximation: Check removed vertices against the resulting surface and the reverse midpoint probes against the source. These samples alone cannot establish full two-sided error. Use the certified operation for that demand.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One reduction owns stars, source faces, work buffers and the heap. No state carries between calls. Compare the restored connectivity after coordinate and error edits with a fresh reduction, including boundary vertex order.

- satisfied: false

# src/geometry/mesh/AutoMovieGeometryMeshReduction.ts#AutoMovieGeometryMeshReduction.reduceCertified

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryMeshReduction.reduceCertified](../../../src/geometry/mesh/AutoMovieGeometryMeshReduction.ts) chooses a reduced mesh only when use count and geometric certification allow it. A refusal retains the certificate and leaves the source as the drawing choice.

[AutoMovieGeometryMeshReduction.test.ts](../../../src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts) covers the unprofitable bypass and border, group and explicit locks. Include negative or wide group IDs and an unchanged tighter candidate. The 46-case historical run predates these changes.

Both [reduction attempts](../../../src/internal/mesh-reduction/reduceMesh.ts) borrow the immutable packed indices from source preparation. Each takes one writable face copy. Repacking and copying each attempt would require two additional conversions on a retry.

Related assertions appear in `src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts#Certify geometry and projected error separately before mesh reduction` and `src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts#certifies geometric and projected mesh reduction separately with locked seams, flat zero-refinement, and unprofitable bypass (#8133)`. `src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts#reduceCertified skips surface work below the reuse threshold for %i rows` uses four and eight rows.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The unprofitable path computes bounds, locks and digest with zero reductions or surface indices. Otherwise at most two reductions share one merged mask. No mass is requested.
- Shape construction: Each compact candidate indexes original vertices. On first certification failure with positive error, retry once at half tolerance. Preserve the first refusal if both candidates fail.
- Spatial queries: One prepared source supports both directions and the retry. Count a maximum of one source hierarchy and one target hierarchy per distinct candidate. Compare first and later probes against exhaustive source and reduced faces.
- Coupling: Retry changes only the collapse threshold. Certification always uses the original tolerance. Equal source ordinal and index arrays imply identical geometry under that tolerance.
- Numerical decisions: [packReductionFaces](../../../src/internal/mesh-reduction/packReductionFaces.ts) rejects incomplete triples and out-of-range ordinals before narrowing indices. Store group IDs without a signed sentinel or narrowing conversion. Compare lock counts with independent incident group sets, including negative and out-of-range integer labels. Verify refusal order for invalid input and lost locks.
- Approximation: Require both directional bounds on the original surface budget. If the retry reproduces both arrays, reuse the first failure and omit a second certification. The caller still needs a separate view decision.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The position and index snapshots feed digest, locks and reduction through [source preparation](../../../src/internal/mesh-reduction/prepareReductionSource.ts). Source bounds and the lazy tree are shared through retries. Compare a changed seam and its undo with new snapshots and a separately reduced and certified result.

- satisfied: false
