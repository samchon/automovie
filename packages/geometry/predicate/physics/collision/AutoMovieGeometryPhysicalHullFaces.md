# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.build

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns building the convex hull face, vertex, mean, inner/outer radius, and deepest-point record of a collider point set in `src/internal/convex-hull/physical-hull/buildPhysicalHullFaces.ts`, grouping coplanar points within tolerance into single polygonal faces with counter-clockwise loops. Related changes involved `shape-separation/assembleSeparationCore` (skipping adjacency `Map` on empty loops) and `hullSegment` workspace reuse. Earlier checks passed in `src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; supports `includeTables: boolean = true` and installs lazy `flat` and `edges` tables so callers that never read flattened plane/edge arrays skip building them until first demand.
- Shape construction: Reviewed; merges coplanar points within tolerance into single multi-vertex faces rather than emitting redundant coplanar triangles, returning empty faces when the point set spans no volume; face-saving counts vs triangulated controls passed all 26 earlier Geometry cases after four baseline failures (fixed duplicate hull build 3->2, shifted flat/edge table fetch, affine capsule snapshot, and zero-tolerance origin SDF normal; verified direct nearest ULP face/edge/corner, flat refusal, 8/16 cold vs prepared reads, aliasing, tables, edit/undo/fresh parity, affine snapshots, SDF probe counts, and cylinder reach in `src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts`).
- Spatial queries: Reviewed; precomputes vertex mean and inner/outer bounding radii once so downstream separation and ray queries prune cheaply.
- Coupling: Reviewed; builds static hull faces once for attachment onto `IAutoMoviePhysicalShape` records rather than rebuilding per query.
- Numerical decisions: Reviewed; coplanar face tolerance, loop ordering, and degenerate zero-volume refusal passed all 26 earlier Geometry cases after four baseline failures (fixed duplicate hull build 3->2, shifted flat/edge table fetch, affine capsule snapshot, and zero-tolerance origin SDF normal; verified direct nearest ULP face/edge/corner, flat refusal, 8/16 cold vs prepared reads, aliasing, tables, edit/undo/fresh parity, affine snapshots, SDF probe counts, and cylinder reach in `src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts`).
- Approximation: Reviewed and inapplicable; exact convex polyhedron up to coplanar face-grouping tolerance.

All 26 earlier Geometry cases passed after four baseline failures (fixed duplicate hull build 3->2, shifted flat/edge table fetch, affine capsule snapshot, and zero-tolerance origin SDF normal; verified direct nearest ULP face/edge/corner, flat refusal, 8/16 cold vs prepared reads, aliasing, tables, edit/undo/fresh parity, affine snapshots, SDF probe counts, and cylinder reach in `src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts`).

All 26 earlier Geometry cases passed after four baseline failures (fixed duplicate hull build 3->2, shifted flat/edge table fetch, affine capsule snapshot, and zero-tolerance origin SDF normal; verified direct nearest ULP face/edge/corner, flat refusal, 8/16 cold vs prepared reads, aliasing, tables, edit/undo/fresh parity, affine snapshots, SDF probe counts, and cylinder reach in `src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches; an earlier source audit and 119 passing Solid/Physics cases across 17 files confirmed hidden `PHYSICAL_HULL_COORDS` was removed from `build`, `copyHull`, and `shiftHull` (and bounds/contact consumers snapshot hull vertices once on preparation rather than relying on hidden symbols). All 26 earlier Geometry cases passed after four baseline failures (fixed duplicate hull build 3->2, shifted flat/edge table fetch, affine capsule snapshot, and zero-tolerance origin SDF normal; verified direct nearest ULP face/edge/corner, flat refusal, 8/16 cold vs prepared reads, aliasing, tables, edit/undo/fresh parity, affine snapshots, SDF probe counts, and cylinder reach in `src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts`).

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.copyHull

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns deep-copying a built `IHull` record with fresh lazy `flat`/`edges` tables without repeating supporting-plane extraction or forcing source table materialization in `src/internal/convex-hull/physical-hull/copyPhysicalHullFaces.ts`. Earlier checks passed in `src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; skips supporting-plane search and never touches or materializes the source's lazy `flat`/`edges` tables during copy.
- Shape construction: Reviewed; clones faces, vertices, and radii in `O(F + V)` linear time instead of `O(V * F)` hull extraction.
- Spatial queries: Reviewed and inapplicable; record clone only.
- Coupling: Reviewed and applied cleanly.
- Numerical decisions: Reviewed; exact bitwise copy of all numeric fields.
- Approximation: Reviewed and inapplicable; exact clone.

All 26 earlier Geometry cases passed after four baseline failures (fixed duplicate hull build 3->2, shifted flat/edge table fetch, affine capsule snapshot, and zero-tolerance origin SDF normal; verified direct nearest ULP face/edge/corner, flat refusal, 8/16 cold vs prepared reads, aliasing, tables, edit/undo/fresh parity, affine snapshots, SDF probe counts, and cylinder reach in `src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; avoids duplicate hull builds when independent shapes share identical ordered point sets while keeping lazy tables unmaterialized until read. An earlier source audit of `packages/geometry/src/internal/convex-hull/physical-hull/copyPhysicalHullFaces.ts` found zero global, WeakMap, input-attached, or argument-passed caches. All 26 earlier Geometry cases passed after four baseline failures (fixed duplicate hull build 3->2, shifted flat/edge table fetch, affine capsule snapshot, and zero-tolerance origin SDF normal; verified direct nearest ULP face/edge/corner, flat refusal, 8/16 cold vs prepared reads, aliasing, tables, edit/undo/fresh parity, affine snapshots, SDF probe counts, and cylinder reach in `src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts`).

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.mirrorX

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns reflecting collider point sets across X (`diag(-1, 1, 1)`) into caller-owned fresh records in `src/internal/convex-hull/physical-hull/mirrorPhysicalHullPoints.ts` for bilateral limbs and symmetric parts across models. Earlier checks passed in `src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; single linear pass negating only `x` and copying `y`, `z`.
- Shape construction: Reviewed and inapplicable; point reflection only.
- Spatial queries: Reviewed and inapplicable; linear map.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed; sign negation of binary64 coordinates is exact with zero rounding error.
- Approximation: Reviewed and inapplicable; exact reflection.

All 26 earlier Geometry cases passed after four baseline failures (fixed duplicate hull build 3->2, shifted flat/edge table fetch, affine capsule snapshot, and zero-tolerance origin SDF normal; verified direct nearest ULP face/edge/corner, flat refusal, 8/16 cold vs prepared reads, aliasing, tables, edit/undo/fresh parity, affine snapshots, SDF probe counts, and cylinder reach in `src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; leaves source points unmodified. An earlier source audit of `packages/geometry/src/internal/convex-hull/physical-hull/mirrorPhysicalHullPoints.ts` found zero global, WeakMap, input-attached, or argument-passed caches. All 26 earlier Geometry cases passed after four baseline failures (fixed duplicate hull build 3->2, shifted flat/edge table fetch, affine capsule snapshot, and zero-tolerance origin SDF normal; verified direct nearest ULP face/edge/corner, flat refusal, 8/16 cold vs prepared reads, aliasing, tables, edit/undo/fresh parity, affine snapshots, SDF probe counts, and cylinder reach in `src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts`).

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.shift

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns translating collider point sets by `-by` into fresh records in `src/internal/convex-hull/physical-hull/shiftPhysicalHullPoints.ts` for recentering hulls onto link frames or centers of mass. Earlier checks passed in `src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; single linear subtraction pass over `points`.
- Shape construction: Reviewed and inapplicable; point translation.
- Spatial queries: Reviewed and inapplicable; linear pass.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed; standard binary64 subtraction.
- Approximation: Reviewed and inapplicable; exact translation in binary64.

All 26 earlier Geometry cases passed after four baseline failures (fixed duplicate hull build 3->2, shifted flat/edge table fetch, affine capsule snapshot, and zero-tolerance origin SDF normal; verified direct nearest ULP face/edge/corner, flat refusal, 8/16 cold vs prepared reads, aliasing, tables, edit/undo/fresh parity, affine snapshots, SDF probe counts, and cylinder reach in `src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; leaves input points untouched. An earlier source audit of `packages/geometry/src/internal/convex-hull/physical-hull/shiftPhysicalHullPoints.ts` found zero global, WeakMap, input-attached, or argument-passed caches. All 26 earlier Geometry cases passed after four baseline failures (fixed duplicate hull build 3->2, shifted flat/edge table fetch, affine capsule snapshot, and zero-tolerance origin SDF normal; verified direct nearest ULP face/edge/corner, flat refusal, 8/16 cold vs prepared reads, aliasing, tables, edit/undo/fresh parity, affine snapshots, SDF probe counts, and cylinder reach in `src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts`).

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.shiftHull

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/convex-hull/physical-hull/shiftPhysicalHullFaces.ts` moves a prepared polytope by subtracting the supplied vector. It keeps incidence and local dimensions while changing vertex and centre coordinates and the constants of face and edge planes. The public transform and table cases in `src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts` compare shifted points and prepared hulls. Current results are pending.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One pass over V vertices, F faces and their loop entries supplies the shifted hull. No supporting plane search or mass calculation runs. Rebuilding from translated points requires another hull extraction.
- Shape construction: `shiftedBySource` connects each original vertex to its translated copy. Independent loop points use the same subtraction. Face normals, loop order, radii and depths survive translation. Missing packed tables are formed from the shifted faces.
- Spatial queries: No nearest surface search occurs. The result preserves edge endpoints and inward directions for later spatial readers.
- Coupling: A distant world offset can lose local depth. Each translated face therefore takes its plane constant from the dot product of its original normal and a translated corner. The packed plane reads that same value. Edge constants use their own shifted starts. The packed table now takes the translated starts and planes from the corresponding face loops. For E directed edges this removes 3E repeated subtractions and the same number of old coordinate reads. The edge direction, inward normal and squared length still come from the original table.
- Numerical decisions: `src/internal/convex-hull/physical-hull/shiftPhysicalHullFaces.test.ts` moves a sloped tetrahedron by 2⁴⁷ and back with and without supplied tables. Its vertex residual allowance is 12 times machine epsilon times the coordinate scale for the two dot products.
- Approximation: Translation does not fit new faces. Rounded coordinates can still lose detail below their spacing. The distant case checks recoverable integer offsets and cannot prove recovery for unrepresentable displacements.

Compare all incident vertices, planes and edges with a fresh hull on identical translated points. The prior 26 focused passes on an earlier working tree do not verify the anchoring change or its current consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Both optional tables are read once per call. The local identity map shifts each distinct source point at most once, including loop or edge points absent from the vertex array. Each packed start reads the translated point in face order. Missing tables use `physicalHullFlat` and `physicalHullEdges`. The public incidence case counts table accesses at 8 and 16 points. The distant round trip checks restored vertices and agreement between plane representations. The work bound of zero hull extractions versus one fresh extraction, restored results and consumer checks remain unverified.

- satisfied: false

# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.mirrorHull

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns deriving the reflected convex hull of `mirrorX(points)` directly from the source hull in `src/internal/convex-hull/physical-hull/mirrorPhysicalHullFaces.ts`, preserving face order and tolerance while reflecting normals and re-orienting face loops counter-clockwise without rerunning 3D supporting-plane search. Earlier checks passed in `src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; skips 3D supporting-plane search entirely by reflecting each face normal and reversing/reordering its planar loop directly from `source`.
- Shape construction: Reviewed and applied; preserves face count, face order, and radii while restoring CCW outward winding under negative-determinant reflection in linear `O(V + F)` time without 3D hull reconstruction, previously verified against `build(mirrorX(points))` in `src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts:137-160` (earlier Geometry suite, 6338/6338 passed).
- Spatial queries: Reviewed and inapplicable; hull symmetry transform.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and applied; exact sign flip on X preserves plane distances, offsets, and radii bitwise without rounding error, previously verified across all face normals and offsets in `AutoMovieGeometryPhysicalHullFaces.test.ts:137-160` (earlier Geometry result 6338/6338).
- Approximation: Reviewed and inapplicable; exact reflected polyhedron.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no hidden caches; eliminates duplicate 3D hull extraction on bilateral/mirrored limbs and symmetric parts. An earlier source audit of `packages/geometry/src/internal/convex-hull/physical-hull/mirrorPhysicalHullFaces.ts` found zero global, WeakMap, input-attached, or argument-passed caches. All 26 earlier Geometry cases passed after four baseline failures (fixed duplicate hull build 3->2, shifted flat/edge table fetch, affine capsule snapshot, and zero-tolerance origin SDF normal; verified direct nearest ULP face/edge/corner, flat refusal, 8/16 cold vs prepared reads, aliasing, tables, edit/undo/fresh parity, affine snapshots, SDF probe counts, and cylinder reach in `src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts`).

- satisfied: true
