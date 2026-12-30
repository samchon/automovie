# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareBoneRotation

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified. [prepareBoneRotation](../../src/internal/skinning/prepareBoneRotation.ts) materializes the first-occurrence index on a hint miss. Compare repeated misses with the original pose order.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns prepared O(1) bone-rotation lookup by `(name, hintIndex)` over one unchanged posed bone array in [prepareBoneRotation.ts](../../src/internal/skinning/prepareBoneRotation.ts), avoiding building a `Map` when hint indices hit while lazily indexing first occurrences on the first miss and throwing on absent names without caller-specific rules. Earlier checks passed in [AutoMovieGeometrySkinning.test.ts](../../src/skinning/AutoMovieGeometrySkinning.test.ts) (earlier result `43/43`).

[prepareHumanFoldActivity](../../../human/src/internal/body-correctives/prepareHumanFoldActivity.ts) reads [prepareBoneRotation](../../src/internal/skinning/prepareBoneRotation.ts). [src/skinning/AutoMovieGeometrySkinning.test.ts#skin readers index rotation misses once and bind one anchor per rigid attachment](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L56) counts a single hint hit and one full pass after a miss. Duplicate names and reordered bones still need a first-occurrence comparison.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `prepareBoneRotation.ts`; checks `posed[hintIndex]?.bone === name` in O(1) with `names === 1` on hint hit and builds a name-to-index `Map` lazily once on the first hint miss (`names === count + 1` across `count = 8, 16` lookups plus absent-name throw in `AutoMovieGeometrySkinning.test.ts`).
- Shape construction: Reviewed and inapplicable; bone-pose lookup helper.
- Spatial queries: Reviewed and inapplicable; indexed/hash lookup only.
- Coupling: Reviewed and applied cleanly.
- Numerical decisions: Reviewed and applied; throws on absent bone names and returns exact bone rotation deterministically (`AutoMovieGeometrySkinning.test.ts`).
- Approximation: Reviewed and inapplicable; exact bone lookup.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`prepareBoneRotation.ts`). Builds the lazy name-to-index `Map` at most once per prepared reader on the first hint miss (`0` builds when hints hit: `names === 1`; `1` index pass on miss: `names === count + 1` across `count = 8, 16` subsequent probes without rebuilding in `AutoMovieGeometrySkinning.test.ts`).

- satisfied: false

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinMesh

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing pose-driven mesh skinning (morph targets, fold correctives, and joint blending into a fresh `number[]` XYZ buffer) in [prepareSkinMesh.ts](../../src/internal/skinning/prepareSkinMesh.ts) without depending on `three.js` or caller-specific rules. Earlier checks passed in [AutoMovieGeometrySkinning.test.ts](../../src/skinning/AutoMovieGeometrySkinning.test.ts) (earlier result `43/43`).

[prepareSkinMesh](../../src/internal/skinning/prepareSkinMesh.ts) constructs the returned posed coordinates with the prepared evaluator. [src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#verifies skin mesh, in-place skinning, Jacobians, offsets, normals, bone hold, heat weighting and contact across scales and methods](../../src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#L296) compares returned and in-place skinning across methods. A retained result needs comparison after a subsequent pose.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `prepareSkinMesh.ts`; precomputes inverse rest bone frames, joint lookups, and fold corrective bindings once at setup (`reads === afterBuild`, `0` weight reads across `count = 8, 16` pose probes in `AutoMovieGeometrySkinning.test.ts`).
- Shape construction: Reviewed and applied; deforms existing vertices preserving source mesh topology and vertex ordinals.
- Spatial queries: Reviewed and inapplicable; linear vertex blend.
- Coupling: Reviewed and applied; shares skinning core with `prepareSkinMeshInto` with exact output parity (`placed(bones) === Array.from(out)`).
- Numerical decisions: Reviewed and applied; matches fresh `prepareSkinMesh(mesh, rest)` identically across rest and bent poses (`AutoMovieGeometrySkinning.test.ts`).
- Approximation: Reviewed and inapplicable; exact authored skinning formula.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`prepareSkinMesh.ts`, `prepareSkinMeshInto.ts`). Builds skinning tables once when new or invalidated (`1` build) and reuses them across first and later alternating rest/bent pose probes (`count = 8, 16`) with `reads === afterBuild` (`0` rebuilds) and exact fresh parity (`AutoMovieGeometrySkinning.test.ts`, earlier result `43/43`).

- satisfied: false

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinMeshInto

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns zero-allocation in-place mesh skinning into a caller-owned `Float64Array` (supporting optional vertex `subset`, precomputed corrective `offsets`, and optional `9 * k` row-major 3x3 skin `matrices` in one pass) in [prepareSkinMeshInto.ts](../../src/internal/skinning/prepareSkinMeshInto.ts) without caller-specific rules. Earlier checks passed in [AutoMovieGeometrySkinning.test.ts](../../src/skinning/AutoMovieGeometrySkinning.test.ts) (earlier result `43/43`).

[prepareBodyTargetPoser](../../../human/src/internal/body-correctives/prepareBodyTargetPoser.ts) uses [prepareSkinMeshInto](../../src/internal/skinning/prepareSkinMeshInto.ts) with the original rest mesh. [src/skinning/AutoMovieGeometrySkinning.test.ts#skin readers reuse topology and weights across pose edits and restored folds](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L96) counts repeated weight reads while switching poses. [src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#verifies skin mesh, in-place skinning, Jacobians, offsets, normals, bone hold, heat weighting and contact across scales and methods](../../src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#L296) compares the two mesh entry points. Aliased destination and shortened buffers need separate controls.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `prepareSkinMeshInto.ts`; writes only listed `subset` vertices when supplied, skips corrective recomputation when `offsets` are provided, skips Jacobian calculation when `matrices` is absent, and performs `0` weight re-reads after setup across `count = 8, 16` poses (`AutoMovieGeometrySkinning.test.ts`).
- Shape construction: Reviewed and applied; writes deformed vertex coordinates in place preserving source vertex ordinals cleanly for mesh hierarchy refitting.
- Spatial queries: Reviewed and inapplicable; vertex skinning loop.
- Coupling: Reviewed and applied; fuses vertex skinning and optional 3x3 linear skin Jacobians in one pass over vertex weights.
- Numerical decisions: Reviewed and applied; matches `prepareSkinMesh` and fresh preparations identically across rest and bent poses (`AutoMovieGeometrySkinning.test.ts`).
- Approximation: Reviewed and inapplicable; exact affine skinning evaluation.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`prepareSkinMeshInto.ts`). Builds skinning tables once when new or invalidated (`1` build) and reuses them across `count = 8, 16` alternating rest/bent probes writing directly into caller-owned `Float64Array` buffers with `0` weight re-reads (`reads === afterBuild`), preserved vertex ordinals, and exact fresh parity (`AutoMovieGeometrySkinning.test.ts`, earlier result `43/43`).

- satisfied: false

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareFoldOffsets

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing corrective fold offsets alongside a writable physical vertex group table (`IPreparedFoldOffsets`) in [prepareFoldOffsets.ts](../../src/internal/skinning/prepareFoldOffsets.ts) so another pass can share the physical grouping without caller-specific rules. Earlier checks passed in [AutoMovieGeometrySkinning.test.ts](../../src/skinning/AutoMovieGeometrySkinning.test.ts) (earlier result `43/43`).

[prepareSwingTargets](../../../human/src/internal/body-correctives/prepareSwingTargets.ts) reads the groups of [prepareFoldOffsets](../../src/internal/skinning/prepareFoldOffsets.ts). It exposes a copy and clears previously written vertices before evaluating the next pose. [src/skinning/AutoMovieGeometrySkinning.test.ts#skin readers reuse topology and weights across pose edits and restored folds](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L96) checks active folds and reset. An edited public group array and a changed seam table still need direct comparison.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `prepareFoldOffsets.ts`; computes physical vertex grouping (`fold.groups === resolveSmoothVertices(mesh)`) and corrective fold bindings once at setup with `0` weight re-reads across `count = 8, 16` pose evaluations (`AutoMovieGeometrySkinning.test.ts`).
- Shape construction: Reviewed and applied; produces rest-space corrective fairing deltas only on fold vertices.
- Spatial queries: Reviewed and inapplicable; vertex-fold evaluation.
- Coupling: Reviewed and applied; shares physical grouping cleanly between folds and downstream passes (`fold.offsets(bones) === offsets(bones)`).
- Numerical decisions: Reviewed and applied; matches `prepareSkinOffsets` identically across rest and bent poses (`AutoMovieGeometrySkinning.test.ts`).
- Approximation: Reviewed and inapplicable; exact corrective fold formula.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`prepareFoldOffsets.ts`). Builds physical vertex grouping and corrective fold bindings once when new or invalidated (`1` build) and reuses them across `count = 8, 16` alternating rest/bent probes with `0` rebuilds (`reads === afterBuild`) and exact edit/undo parity (`AutoMovieGeometrySkinning.test.ts`, earlier result `43/43`).

- satisfied: false

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinOffsets

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing per-pose rest-space fold fairing displacements (`Float64Array`) in [prepareSkinOffsets.ts](../../src/internal/skinning/prepareSkinOffsets.ts) for GPU/external renderers that blend joints themselves without caller-specific rules. Earlier checks passed in [AutoMovieGeometrySkinning.test.ts](../../src/skinning/AutoMovieGeometrySkinning.test.ts) (earlier result `43/43`).

[prepareHumanJawPose](../../../human/src/internal/skin-rig/prepareHumanJawPose.ts) copies the rest-space displacements from [prepareSkinOffsets](../../src/internal/skinning/prepareSkinOffsets.ts). [src/skinning/AutoMovieGeometrySkinning.test.ts#skin readers reuse topology and weights across pose edits and restored folds](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L96) checks the moved set on bend and its return to zero. A compatible topology and a replaced index array need comparison against fresh preparation.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `prepareSkinOffsets.ts`; skips full vertex skinning and evaluates only fold-region corrective deltas into a reusable per-reader buffer with `0` weight re-reads across `count = 8, 16` poses (`AutoMovieGeometrySkinning.test.ts`).
- Shape construction: Reviewed and inapplicable; corrective displacement buffer.
- Spatial queries: Reviewed and inapplicable; fold evaluation.
- Coupling: Reviewed and applied; matches `prepareFoldOffsets(mesh, rest).offsets(bones)` identically across rest and bent poses.
- Numerical decisions: Reviewed and applied; previously verified exact rest/bent parity and repeated edit/restore consistency in `AutoMovieGeometrySkinning.test.ts`.
- Approximation: Reviewed and inapplicable; exact fold fairing offsets.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`prepareSkinOffsets.ts`). Builds fold bindings and one reader-owned `Float64Array` output buffer once when new or invalidated (`1` build) and reuses them across `count = 8, 16` alternating rest/bent probes with `0` rebuilds (`reads === afterBuild`) and exact edit/undo parity (`AutoMovieGeometrySkinning.test.ts`, earlier result `43/43`).

- satisfied: false

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinNormals

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing rest-space normal-delta additions caused by corrective folds at deep bends in [prepareSkinNormals.ts](../../src/internal/skinning/prepareSkinNormals.ts) for GPU/draw consumers that blend joints themselves without caller-specific rules. Earlier checks passed in [AutoMovieGeometrySkinning.test.ts](../../src/skinning/AutoMovieGeometrySkinning.test.ts) (earlier result `43/43`).

[prepareSkinNormals](../../src/internal/skinning/prepareSkinNormals.ts) obtains plain and shifted positions from the same [prepareSkinBlend](../../src/internal/skinning/prepareSkinBlend.ts) palette. [src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#verifies skin mesh, in-place skinning, Jacobians, offsets, normals, bone hold, heat weighting and contact across scales and methods](../../src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#L296) checks finite normals for the exercised methods. Independent face sums across coincident seams and a cleared correction remain due.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `prepareSkinNormals.ts`; restricts normal computation to faces incident to requested `vertices`, writes directly into caller-owned `out`, shares smooth vertex groups via `resolveSmoothVertices`, and incurs `0` weight re-reads across `count = 8, 16` poses (`AutoMovieGeometrySkinning.test.ts`).
- Shape construction: Reviewed and inapplicable; shading normal correction.
- Spatial queries: Reviewed and inapplicable; incident-face normal accumulation.
- Coupling: Reviewed and applied; consumes precomputed `offsets` from `prepareSkinOffsets` so fold offsets are never evaluated twice.
- Numerical decisions: Reviewed and applied; previously verified deterministic rest/bent normal outputs across `count = 8, 16` alternating poses (`AutoMovieGeometrySkinning.test.ts`).
- Approximation: Reviewed and inapplicable; exact posed-vs-unfolded unit normal difference.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`prepareSkinNormals.ts`). Builds smooth groups and incident-face tables once when new or invalidated (`1` build) and reuses them across `count = 8, 16` alternating rest/bent probes writing directly into `out` with `0` rebuilds (`reads === afterBuild`) and exact edit/undo parity (`AutoMovieGeometrySkinning.test.ts`, earlier result `43/43`).

- satisfied: false

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.resolveSmoothVertices

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns mapping each mesh vertex to the first vertex sharing both its physical point and unit normal in [resolveSmoothVertices.ts](../../src/internal/skinning/resolveSmoothVertices.ts) so smooth UV seams receive identical shading corrections without caller-specific rules. Earlier checks passed in [AutoMovieGeometrySkinning.test.ts](../../src/skinning/AutoMovieGeometrySkinning.test.ts) (earlier result `43/43`).

[prepareModelSkins](../../src/internal/skin-keys/prepareModelSkins.ts) asks [resolveSmoothVertices](../../src/internal/skinning/resolveSmoothVertices.ts) for rest normal groups. [src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#handles empty inputs and resolves smooth vertices and skin weight slopes across scales](../../src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#L208) checks representatives 0, 1, 2, 0, 4 and identity when normals are absent. A changed seam normal still needs a fresh grouping comparison.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `resolveSmoothVertices.ts`; returns identity mapping immediately for meshes without normals and groups matching `(physicalVertex, normal)` pairs in one linear pass.
- Shape construction: Reviewed and inapplicable; vertex-normal equivalence table.
- Spatial queries: Reviewed and inapplicable; hash grouping only.
- Coupling: Reviewed and applied; matches `prepareFoldOffsets(mesh, rest).groups` identically in `AutoMovieGeometrySkinning.test.ts`.
- Numerical decisions: Reviewed and applied; exact deterministic smooth-group identity previously verified in `AutoMovieGeometrySkinning.test.ts`.
- Approximation: Reviewed and inapplicable; exact seam-vertex grouping.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`resolveSmoothVertices.ts`). Builds no spatial, loft, winding, or skin index, returns an owned `Int32Array` group map shared by `prepareFoldOffsets` and `prepareSkinNormals`, and matches `fold.groups` identically (`AutoMovieGeometrySkinning.test.ts`, earlier result `43/43`).

- satisfied: false

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinJacobians

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing exact 3x3 linear skinning Jacobian readers (`9` row-major entries per requested vertex into caller-owned `out`) in [prepareSkinJacobians.ts](../../src/internal/skinning/prepareSkinJacobians.ts) without caller-specific rules. Earlier checks passed in [AutoMovieGeometrySkinning.test.ts](../../src/skinning/AutoMovieGeometrySkinning.test.ts) (earlier result `43/43`).

[prepareHumanSkinTurnBack](../../../human/src/internal/skin-rig/prepareHumanSkinTurnBack.ts) reads [prepareSkinJacobians](../../src/internal/skinning/prepareSkinJacobians.ts). Translation is unnecessary for a vector derivative and empty demand skips pose work. [src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#verifies skin mesh, in-place skinning, Jacobians, offsets, normals, bone hold, heat weighting and contact across scales and methods](../../src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#L296) checks identity diagonal entries and a short destination. Rotated derivatives still need independent finite differences.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `prepareSkinJacobians.ts`; computes only the 3x3 linear blend matrices for listed `vertices` directly into caller-owned `out` with `0` weight re-reads across `count = 8, 16` alternating poses (`AutoMovieGeometrySkinning.test.ts`).
- Shape construction: Reviewed and inapplicable; differential skinning operator.
- Spatial queries: Reviewed and inapplicable; indexed vertex loop.
- Coupling: Reviewed and applied; matches the exact affine differential of `prepareSkinMeshInto` for fixed weights.
- Numerical decisions: Reviewed and applied; previously verified exact rest/bent Jacobian output consistency across edit and undo (`AutoMovieGeometrySkinning.test.ts`).
- Approximation: Reviewed and inapplicable; exact linear derivative of affine skinning.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`prepareSkinJacobians.ts`). Builds rest bone inverses once when new or invalidated (`1` build) and reuses them across `count = 8, 16` alternating rest/bent probes writing directly into caller-owned `Float64Array` with `0` rebuilds (`reads === afterBuild`) and exact edit/undo parity (`AutoMovieGeometrySkinning.test.ts`, earlier result `43/43`).

- satisfied: false

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareHanging

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns transferring skinning weights from a reference skin surface (at rest or optional `stance`) onto rigid hung meshes or single-anchor attachments in [prepareSkinHanging.ts](../../src/internal/skinning/prepareSkinHanging.ts) without caller-specific rules. Earlier checks passed in [AutoMovieGeometrySkinning.test.ts](../../src/skinning/AutoMovieGeometrySkinning.test.ts) (earlier result `43/43`).

[prepareDressingWearer](../../../human/src/internal/model/prepareDressingWearer.ts) binds [prepareSkinHanging](../../src/internal/skinning/prepareSkinHanging.ts). [src/skinning/AutoMovieGeometrySkinning.test.ts#skin readers preserve all corner influences as attachment rows widen](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L24) detects truncation of widening corner rows and [src/skinning/AutoMovieGeometrySkinning.test.ts#skin readers index rotation misses once and bind one anchor per rigid attachment](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L56) counts one rigid anchor read. A reordered parent chain still needs comparison.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `prepareSkinHanging.ts`; builds the skin surface spatial index once at preparation (for rest or posed `stance`), and for anchored meshes reads the anchor once (`reads === 1` regardless of `count = 8, 16` mesh vertices, eliminating repeated anchored nearest/weight solves; `AutoMovieGeometrySkinning.test.ts`).
- Shape construction: Reviewed and applied; returns a skinned copy preserving rest geometry and round-tripping posed `stance` attachments back to source coordinates (`prepareSkinMesh(fromRest, rest)(bonesNow) === source.positions`).
- Spatial queries: Reviewed and applied; queries the prepared skin surface once per anchor (`reads === 1` across `count = 8, 16` vertices) rather than per vertex.
- Coupling: Reviewed and applied; cleanly decouples skin-surface indexing from each hung mesh.
- Numerical decisions: Reviewed and applied; assigns exact nearest bone index and unit weight across `x = 0, 1, 0` edit/undo and matches fresh `prepareHanging(mesh)` identically (`AutoMovieGeometrySkinning.test.ts`).
- Approximation: Reviewed and applied. [prepareNearestSurfaceSearch.ts](../../src/internal/surface-tree/prepareNearestSurfaceSearch.ts) can decide a tie or a radius limit with an exact squared distance independently of the returned weights. `needsExactSurfaceWeights.ts` requests exact shares on edges and when the squared residual is uncertain. [prepareSkinHanging.ts](../../src/internal/skinning/prepareSkinHanging.ts) combines all positive contributions from the three corners, ordered by descending weight and then joint index. It normalizes the full row. A fixed anchor copies that row. If separate rows exceed the original stride, it records their starts and pads them backwards once after the widest row is known. Up to three disjoint corner palettes fit without truncation.

An earlier working tree returned x coordinates 0.5 and 0.25 instead of 2.5 and 3.25. The old stride of one discarded two joints. In [AutoMovieGeometrySkinning.test.ts](../../src/skinning/AutoMovieGeometrySkinning.test.ts), the corner translations 0, 4 and 8 now give displacement `4x + 8y` for both linear and dual-quaternion skinning, including anchor reuse, width changes from one to three and back, and pose undo. After the repair, all 22 tests passed across the public file, [prepareSkinHanging.test.ts](../../src/internal/skinning/prepareSkinHanging.test.ts) and [prepareNearestSurfacePoint.test.ts](../../src/internal/mesh-nearest/prepareNearestSurfacePoint.test.ts), including projected weights, ties and hard radii.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`prepareSkinHanging.ts`). Builds the skin surface index once when `(skin, stance)` is new or invalidated (`1` build) and reuses it across `x = 0, 1, 0` edit and undo (`reads === 1` per anchor across `count = 8, 16` vertices, `0` index rebuilds) with exact parity against fresh `prepareHanging(mesh)` (`AutoMovieGeometrySkinning.test.ts`, earlier result `43/43`).

- satisfied: false

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinSlopes

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns precomputing rest-surface gradients of bone skinning weights (`ISkinSlopeLayout | undefined`) in [prepareSkinSlopes.ts](../../src/internal/skinning/prepareSkinSlopes.ts) so GPU/external skinning shaders can adjust surface normals accurately where bone weights vary across triangles without caller-specific rules. Earlier checks passed in [AutoMovieGeometrySkinning.test.ts](../../src/skinning/AutoMovieGeometrySkinning.test.ts) (earlier result `43/43`).

[buildModelTemplate](../../../render/src/internal/scene-assembly/buildModelTemplate.ts) uses [prepareSkinSlopes](../../src/internal/skinning/prepareSkinSlopes.ts). It compares influence rows by joint and accumulates the active contributions in binary64 workspace. [src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#handles empty inputs and resolves smooth vertices and skin weight slopes across scales](../../src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#L208) checks inverse scale and [src/skinning/AutoMovieGeometrySkinning.test.ts#skin readers reuse topology and weights across pose edits and restored folds](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L96) exercises edit and undo. A permuted influence order with unchanged values needs a direct comparison.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `prepareSkinSlopes.ts`; returns `undefined` immediately when no bone weight varies across the surface and writes only active joint gradients into caller-owned `Float32Array` buffers.
- Shape construction: Reviewed and inapplicable; per-vertex/face weight-gradient metadata.
- Spatial queries: Reviewed and inapplicable; single mesh topology pass.
- Coupling: Reviewed and applied; matches independent `prepareSkinSlopes(triangle())` joints, ranges, and written values across `extent = 1, 2, 1` (`AutoMovieGeometrySkinning.test.ts`).
- Numerical decisions: Reviewed and applied; previously verified exact gradient parity against an independent fresh preparation across `extent = 1, 2, 1` edit and undo (`AutoMovieGeometrySkinning.test.ts`).
- Approximation: Reviewed and inapplicable; exact piecewise-linear weight gradient per triangle.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`prepareSkinSlopes.ts`). Builds slope layout once when new or invalidated (`1` build, `0` when weights are constant) and reuses it across `extent = 1, 2, 1` edit and undo writing into caller-owned `Float32Array` with exact parity against an independent preparation (`AutoMovieGeometrySkinning.test.ts`, earlier result `43/43`).

- satisfied: false

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinHold

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing rest-space pullback offsets (`prepareSkinHold`) in [prepareSkinHold.ts](../../src/internal/skinning/prepareSkinHold.ts) that keep posed vertices no farther from their carrying bones than at rest during offline corrective shape creation without caller-specific rules. Earlier checks passed in [AutoMovieGeometrySkinning.test.ts](../../src/skinning/AutoMovieGeometrySkinning.test.ts) (earlier result `43/43`).

[prepareSwingTargets](../../../human/src/internal/body-correctives/prepareSwingTargets.ts) asks [prepareSkinHold](../../src/internal/skinning/prepareSkinHold.ts) for displacement from the supporting segment. The pose supplies both mapped vertices and joint frames. [src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#verifies skin mesh, in-place skinning, Jacobians, offsets, normals, bone hold, heat weighting and contact across scales and methods](../../src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#L296) checks zero at rest and finite motion on bend. Extremely long and short segments need independent distances.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `prepareSkinHold.ts`; precomputes rest vertex-to-bone distances once at setup and writes corrective pullback deltas directly into caller-owned `Float64Array` buffers with `0` weight re-reads across `count = 8, 16` alternating poses (`AutoMovieGeometrySkinning.test.ts`).
- Shape construction: Reviewed and inapplicable; rest-space corrective displacement pass.
- Spatial queries: Reviewed and applied; measures vertex distance only to its own carrying bone segments rather than all bones.
- Coupling: Reviewed and applied; isolated from draw-time paths cleanly.
- Numerical decisions: Reviewed and applied; previously verified deterministic rest/bent pullback displacements across `count = 8, 16` alternating poses (`AutoMovieGeometrySkinning.test.ts`).
- Approximation: Reviewed and inapplicable; exact radial bone-distance clamping.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`prepareSkinHold.ts`). Builds rest bone distances once when new or invalidated (`1` build) and reuses them across `count = 8, 16` alternating rest/bent probes with `0` rebuilds (`reads === afterBuild`) and exact edit/undo parity (`AutoMovieGeometrySkinning.test.ts`, earlier result `43/43`).

- satisfied: false

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareRestSphere

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns computing the AABB-centered bounding sphere (`ISkinRestSphere`) of packed rest vertex positions `[x, y, z, ...]` in [prepareRestSphere.ts](../../src/internal/skinning/prepareRestSphere.ts) for fast posed culling envelopes (`computePoseEnvelope`) without caller-specific rules. Earlier checks passed in [AutoMovieGeometrySkinning.test.ts](../../src/skinning/AutoMovieGeometrySkinning.test.ts) (earlier result `43/43`).

[computeSkinPoseEnvelope](../../../render/src/internal/skeletal-pose/computeSkinPoseEnvelope.ts) retains [prepareRestSphere](../../src/internal/skinning/prepareRestSphere.ts). [src/skinning/AutoMovieGeometrySkinning.test.ts#skin envelopes read each rest point twice and retain their workspace across palette edits](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L172) counts two xyz reads per point. [src/skinning/AutoMovieGeometrySkinning.test.ts#skin envelopes preserve finite radii and centres outside the squared range](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L208) checks finite centre and radius where squared distances overflow. Near-boundary containment remains unverified.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `prepareRestSphere.ts`; reads each vertex coordinate twice (`reads === 6 * count` across `count = 8, 16` and `radius = 1, 2, 1` in `AutoMovieGeometrySkinning.test.ts`) in two zero-allocation linear passes with no spatial tree build.
- Shape construction: Reviewed and inapplicable; bounding sphere computation.
- Spatial queries: Reviewed and applied; provides a conservative rest bounding sphere reused across all poses by `computePoseEnvelope`.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and applied in `prepareRestSphere.ts` and `midpoint.ts`; avoids overflow/underflow in midpoint and radius computation across `r = 1e-200, 1e200, Number.MAX_VALUE / 2`, preserving exact finite `center.x === 1.5 * r` and exact enclosing `radius` (`AutoMovieGeometrySkinning.test.ts`).
- Approximation: Reviewed and inapplicable; exact AABB-centered enclosing sphere.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`prepareRestSphere.ts`). Builds no spatial, loft, winding, or skin index, reads each rest point exactly twice (`reads === 6 * count` across `count = 8, 16`), and produces exact edit/undo results (`radius = 1, 2, 1`) reused across all poses in `computePoseEnvelope` (`AutoMovieGeometrySkinning.test.ts`, earlier result `43/43`).

- satisfied: false

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.createSkinEnvelopeWorkspace

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns allocating a caller-owned reusable scratch workspace (`ISkinEnvelopeWorkspace`) for `computePoseEnvelope` in [createSkinEnvelopeWorkspace.ts](../../src/internal/skinning/createSkinEnvelopeWorkspace.ts) so per-frame culling sphere updates allocate zero heap memory without hidden module caches or caller-specific rules. Earlier checks passed in [AutoMovieGeometrySkinning.test.ts](../../src/skinning/AutoMovieGeometrySkinning.test.ts) (earlier result `43/43`).

[computeSkinPoseEnvelope](../../../render/src/internal/skeletal-pose/computeSkinPoseEnvelope.ts) supplies the storage to [computePoseEnvelope](../../src/internal/skinning/computePoseEnvelope.ts). [src/skinning/AutoMovieGeometrySkinning.test.ts#skin envelopes read each rest point twice and retain their workspace across palette edits](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L172) compares storage identity and a fresh workspace at two sizes. Growth followed by a smaller active joint set still needs comparison.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `createSkinEnvelopeWorkspace.ts`; allocates typed scratch arrays sized for `initialJoints` once and grows only when a larger joint count arrives, retaining the exact `workspace.reaches` buffer (`workspace.reaches === allocated`) across subsequent `count = 8, 16` palette edits (`AutoMovieGeometrySkinning.test.ts`).
- Shape construction: Reviewed and inapplicable; workspace allocator.
- Spatial queries: Reviewed and inapplicable; memory workspace only.
- Coupling: Reviewed and applied; cleanly decouples zero-allocation per-frame envelope evaluation from global mutable state.
- Numerical decisions: Reviewed and inapplicable; buffer sizing only.
- Approximation: Reviewed and inapplicable; allocator only.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Explicit caller-owned workspace with zero global, `WeakMap`, input-attached, or argument-passed caches (`createSkinEnvelopeWorkspace.ts`). Earlier checks passed in `AutoMovieGeometrySkinning.test.ts` (earlier result `43/43`): grows cleanly from `initialJoints = 1` to `count = 8, 16`, retains `workspace.reaches === allocated` across palette edits (`0` reallocations), and matches a fresh workspace identically across `radius = 1, 2, 1` edit and undo.

- satisfied: false

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.computePoseEnvelope

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns computing a conservative posed joint-only culling sphere using a caller-owned `ISkinEnvelopeWorkspace` in [computePoseEnvelope.ts](../../src/internal/skinning/computePoseEnvelope.ts) (returning `null` if no joints are used, and infinite radius whenever blended dual quaternions can cancel) without caller-specific rules. Earlier checks passed in [AutoMovieGeometrySkinning.test.ts](../../src/skinning/AutoMovieGeometrySkinning.test.ts) (earlier result `43/43`).

[computeSkinPoseEnvelope](../../../render/src/internal/skeletal-pose/computeSkinPoseEnvelope.ts) consumes the radius from [computePoseEnvelope](../../src/internal/skinning/computePoseEnvelope.ts). [src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#computes rest sphere and pose envelope for dual-quaternion and linear palettes](../../src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#L38) covers both palettes. [src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#encloses the skin of two joints in a thousand poses, blended by matrices and by dual quaternions](../../src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#L79) compares a thousand poses against explicit vertices. [src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#grows the spread by the least length of a blended rotation, without a bound where two can cancel](../../src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#L148) checks half-turn growth and cancellation. [src/skinning/AutoMovieGeometrySkinning.test.ts#skin envelopes read each rest point twice and retain their workspace across palette edits](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L172) counts palette reads for a single supplied pair. General three-dimensional joint clouds and an omitted pair table need separate cost observations.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `computePoseEnvelope.ts`; reads O(J + P) palette entries for J joints and P rotation pairs. Without a supplied pair table the dual-quaternion path may visit all pairs. Axis-aligned centres need O(J) spread work and general centres need O(J²) spread work (`accesses <= 16 * count + 8` palette reads across `count = 8, 16` joints in `AutoMovieGeometrySkinning.test.ts`) rather than skinning all mesh vertices, writing intermediates into `workspace` with zero buffer reallocation (`workspace.reaches === allocated`).
- Shape construction: Reviewed and inapplicable; posed bounding-sphere envelope.
- Spatial queries: Reviewed and applied; produces a conservative posed sphere for frustum/broadphase culling, setting infinite radius when dual-quaternion cancellation can occur so culling never falsely rejects a visible mesh.
- Coupling: Reviewed and applied in closed form over per-joint rigid transforms and rest bounding spheres.
- Numerical decisions: Reviewed and applied; matches fresh `createSkinEnvelopeWorkspace(count)` identically across `count = 8, 16` dual-quaternion palettes and `radius = 1, 2, 1` edit/undo (`AutoMovieGeometrySkinning.test.ts`).
- Approximation: Reviewed and applied; conservative bounding-sphere enclosure over all convex joint blends.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`computePoseEnvelope.ts`). Reuses caller-owned `workspace` across `count = 8, 16` palette edits and undo (`radius = 1, 2, 1`) with `0` reallocations (`workspace.reaches === allocated`), `accesses <= 16 * count + 8`, and exact parity with a fresh workspace (`AutoMovieGeometrySkinning.test.ts`, earlier result `43/43`).

- satisfied: false

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.weighBones

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns computing smooth automatic bone skinning weights by bounded heat diffusion on any outward-facing mesh surface (Baran & Popovic 2007) in [meshBoneHeat.ts](../../src/internal/model-skin/meshBoneHeat.ts), accepting optional `held` constraints, joint blend widths, a prebuilt `rayCaster`, and `holdMore` refinement without body-part-specific rules. Earlier checks passed in [AutoMovieGeometrySkinning.test.ts](../../src/skinning/AutoMovieGeometrySkinning.test.ts) (earlier result `43/43`).

[weighSkinRows](../../../human/src/internal/skin-weights/weighSkinRows.ts) uses [meshBoneHeat](../../src/internal/model-skin/meshBoneHeat.ts). [src/skinning/AutoMovieGeometrySkinning.test.ts#skin heat shares coincident bone rays and agrees with an independent mesh query](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L216) counts coincident ray casts and checks an independent mesh query. [src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#verifies skin mesh, in-place skinning, Jacobians, offsets, normals, bone hold, heat weighting and contact across scales and methods](../../src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#L296) checks symmetric weights. A moved occluder still needs a fresh visibility comparison.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `meshBoneHeat.ts`; accepts an optional prebuilt `rayCaster`, shares coincident bone visibility rays across bones (`casts === 3` constant ray casts for `count = 8, 16, 8` bones in `AutoMovieGeometrySkinning.test.ts`), and computes heat weights across all bones from one shared sparse cotangent-Laplacian factorization.
- Shape construction: Reviewed and inapplicable; vertex skin-weight solver.
- Spatial queries: Reviewed and applied; casts deduplicated visibility rays through `rayCaster` (or one internally built BVH), matching the independent built-in mesh query identically (`casts === 3` vs `3 * count`, `AutoMovieGeometrySkinning.test.ts`).
- Coupling: Reviewed and applied; factors the sparse symmetric positive-definite heat matrix once and solves for each bone column.
- Numerical decisions: Reviewed and applied; matches independent built-in query identically across `count = 8, 16, 8` (`AutoMovieGeometrySkinning.test.ts`) plus existing `skinForm.test.ts` controls.
- Approximation: Reviewed and applied; discrete cotangent-Laplacian bone-heat diffusion approximates smooth geodesic skin weights.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`meshBoneHeat.ts`). Accepts optional caller-owned `rayCaster` explicitly (`0` BVH rebuilds when provided), shares coincident visibility rays (`casts === 3` across `count = 8, 16, 8`), factors the sparse Laplacian once across all bones, and matches independent fresh calls identically (`AutoMovieGeometrySkinning.test.ts`, earlier result `43/43`).

- satisfied: false

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinContact

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing pure-geometry implicit skin contact and corrective displacement bindings (`ISkinContactBinding`) from `ILinkContactRequest` without Three.js coupling or caller-specific rules in [prepareSkinContact.ts](../../src/internal/skinning/prepareSkinContact.ts). Earlier checks passed in [AutoMovieGeometrySkinning.test.ts](../../src/skinning/AutoMovieGeometrySkinning.test.ts) (earlier result `43/43`).

[prepareSkinContact](../../src/internal/skinning/prepareSkinContact.ts) validates the buffers and clears the normal deltas for each projection. [src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#prepares pure-geometry skin contact binding for a mesh on one link](../../src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#L179) checks the single-link no-correction branch. [src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#verifies skin mesh, in-place skinning, Jacobians, offsets, normals, bone hold, heat weighting and contact across scales and methods](../../src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#L296) covers method and scale changes. No separate production caller of this public adapter was identified. A nonzero correction followed by no contact still needs a direct buffer check.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `prepareSkinContact.ts`; builds contact and corrective bindings once per link request so per-pose evaluations write directly into caller-owned `Float32Array` buffers with `0` weight re-reads across `count = 8, 16` alternating poses (`report.displacedCount === 3`, `AutoMovieGeometrySkinning.test.ts`).
- Shape construction: Reviewed and applied; preserves rest mesh topology and vertex ordinals while binding contact projection and fold correctives cleanly.
- Spatial queries: Reviewed and applied; delegates overlap gating and field queries to `AutoMovieGeometryImplicitSkinning`.
- Coupling: Reviewed and applied; decouples pure geometric contact bindings completely from Three.js renderers.
- Numerical decisions: Reviewed and applied; previously verified exact rest/bent `contactPositions` and `displacedCount` consistency across `count = 8, 16` alternating poses (`AutoMovieGeometrySkinning.test.ts`).
- Approximation: Reviewed and applied; inherits HRBF field and corrective tolerances.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`prepareSkinContact.ts`). Builds immutable contact and corrective bindings once when new or invalidated (`1` build) and reuses them across `count = 8, 16` alternating rest/bent probes writing directly into `Float32Array` with `0` rebuilds (`reads === afterBuild`) and exact edit/undo parity (`AutoMovieGeometrySkinning.test.ts`, earlier result `43/43`).

- satisfied: false

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinFoldTopology

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareSkinFoldTopology](../../src/internal/skinning/prepareSkinFoldTopology.ts) prepares seam groups and ordered welded neighbours for one rest mesh or patch. [prepareFoldOffsets](../../src/internal/skinning/prepareFoldOffsets.ts) and [prepareSkinFolds](../../src/internal/skinning/prepareSkinFolds.ts) accept this topology. [src/skinning/AutoMovieGeometrySkinning.test.ts#skin readers reuse topology and weights across pose edits and restored folds](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L96) checks fold restoration through the evaluator. Direct public topology construction and incompatible inputs still need coverage.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Build group members and neighbours once on explicit request. The offset-only path can defer fairing until a fold is active.
- Shape construction: [resolveFoldGroups](../../src/internal/skinning/resolveFoldGroups.ts) assigns rest groups. Prefix sums place each vertex in its own group range.
- Spatial queries: Two corner passes count and fill directed adjacency from [skinFoldIndices](../../src/internal/skinning/skinFoldIndices.ts). First occurrence determines neighbour order.
- Coupling: Ordinary and wider fold preparations can use the same graph. Their affected vertices and pose buffers remain separate.
- Numerical decisions: Integer group identifiers and offsets select the same groups in both paths. A comparison against an independent corner walk on a split seam is due.
- Approximation: No decimation or pose-dependent weld is introduced. Rest grouping follows the existing seam rule.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The caller holds the graph for immutable rest arrays. Changing indices invalidates adjacency. Replaced positions or physical vertices require resolving groups before reuse. Compare two fold widths and restored inputs against separate preparations, including source read counts and a changed connectivity case with the same length. No current run or independent review establishes this yet.

- satisfied: false
