# src/physics/collision/AutoMovieGeometryPhysicalHull.ts#AutoMovieGeometryPhysicalHull.prepareNearest

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns prepared signed-distance and nearest-surface-point queries on a convex hull in its shape-local frame in `src/internal/convex-hull/physical-hull/prepareReadPhysicalHullPoint.ts`, serving Physics contact/clearance, Geometry rest checks, and SDF tracing across arbitrary convex point sets. Related changes involved `hullSegment/nearestHullSegmentTriangle` and `prepareSolveHullSegment` (reusable single `Float64Array(3)` per GJK workspace and one idle workspace per prepared hull solver, isolated for nested probes) and `shape-separation/assembleSeparationCore` (skipping adjacency `Map` on empty loops while keeping the segment edge). Earlier checks passed in `src/physics/collision/AutoMovieGeometryPhysicalHull.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; supports `details = false` to omit contact-record allocation and return signed metres alone while preserving identical query and refusal semantics, and flattens face planes and edges once per hull during preparation.
- Shape construction: Reviewed; builds convex hull planes and edge loops once per point set and throws when the points span no volume.
- Spatial queries: Reviewed; projects outside queries only onto facing faces and their edges. Related changes eliminated per-triangle `Float64Array` allocations in `hullSegment` (`0` vs `117` on N=8 sweeps) and empty-loop `Map` builds in `assembleSeparationCore` (`<= 1` vs `9`), passing 28/28 focused Geometry tests and 12 Physics controls (earlier Geometry suite, 6338/6338).
- Coupling: Reviewed; separates once-per-hull plane/edge flattening from per-point signed-distance queries.
- Numerical decisions: Reviewed; outward normal direction, face-loop projection, and zero-volume refusal in `prepareReadPhysicalHullPoint` passed all 26 earlier Geometry cases after four baseline failures (fixed duplicate hull build 3->2, shifted flat/edge table fetch, affine capsule snapshot, and zero-tolerance origin SDF normal; verified direct nearest ULP face/edge/corner, flat refusal, 8/16 cold vs prepared reads, aliasing, tables, edit/undo/fresh parity, affine snapshots, SDF probe counts, and cylinder reach in `src/physics/collision/AutoMovieGeometryPhysicalHull.test.ts`).
- Approximation: Reviewed and inapplicable; exact signed distance to the convex polyhedron in binary64.

All 26 earlier Geometry cases passed after four baseline failures (fixed duplicate hull build 3->2, shifted flat/edge table fetch, affine capsule snapshot, and zero-tolerance origin SDF normal; verified direct nearest ULP face/edge/corner, flat refusal, 8/16 cold vs prepared reads, aliasing, tables, edit/undo/fresh parity, affine snapshots, SDF probe counts, and cylinder reach in `src/physics/collision/AutoMovieGeometryPhysicalHull.test.ts`).

All 26 earlier Geometry cases passed after four baseline failures (fixed duplicate hull build 3->2, shifted flat/edge table fetch, affine capsule snapshot, and zero-tolerance origin SDF normal; verified direct nearest ULP face/edge/corner, flat refusal, 8/16 cold vs prepared reads, aliasing, tables, edit/undo/fresh parity, affine snapshots, SDF probe counts, and cylinder reach in `src/physics/collision/AutoMovieGeometryPhysicalHull.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with zero global, `WeakMap`, input-attached, or argument-passed caches; an earlier source audit confirmed `PHYSICAL_HULL_COORDS`, `CONTACT_*`, and `SHAPE_NEAREST_AT` hidden symbols are removed. All 119 earlier Solid/Physics cases passed across 17 files (`prepareShapeLocalQuery.ts`, `prepareSolveHullSegment.ts`, `physicalShapeBounds.ts`, `prepareShapePairContact.ts`, `AutoMovieGeometryPhysicalHull.test.ts`): builds flattened hull planes, edges, and snapshotted vertices once when new or invalidated (`<= 3 * n` coordinate reads at setup, `0` during first and later probes, bounds consumers snapshot hull vertices isolating `-1 -> -3` edits, `PairContact` captures live hull once vs five with explicit fields, and solver `idle` guard is per-reader rather than global), matching fresh evaluation across edit and undo.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHull.ts#AutoMovieGeometryPhysicalHull.createShapeFactory

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns creating a hull-shape factory sharing one identity rotation record in `src/internal/physical-shape/hull/createPhysicalHullShapeFactory.ts` so callers constructing groups of hull colliders share one immutable identity quaternion and placement helper. Earlier checks passed in `src/physics/collision/AutoMovieGeometryPhysicalHull.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; allocates one shared identity rotation record for the factory rather than creating a new identity quaternion per hull shape.
- Shape construction: Reviewed; delegates actual hull face construction to `buildPhysicalHullFaces` only when a prebuilt `hull` is not passed into `shape(...)`.
- Spatial queries: Reviewed and inapplicable; shape descriptor factory.
- Coupling: Reviewed and applied cleanly.
- Numerical decisions: Reviewed and inapplicable; exact identity quaternion `(0, 0, 0, 1)`.
- Approximation: Reviewed and inapplicable; exact record factory.

All 26 earlier Geometry cases passed after four baseline failures (fixed duplicate hull build 3->2, shifted flat/edge table fetch, affine capsule snapshot, and zero-tolerance origin SDF normal; verified direct nearest ULP face/edge/corner, flat refusal, 8/16 cold vs prepared reads, aliasing, tables, edit/undo/fresh parity, affine snapshots, SDF probe counts, and cylinder reach in `src/physics/collision/AutoMovieGeometryPhysicalHull.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across `createShapeFactory` calls with zero global, `WeakMap`, input-attached, or argument-passed caches; an earlier source audit confirmed `PHYSICAL_HULL_SOURCE_POINTS` and `PHYSICAL_HULL_COORDS` hidden symbols are removed. All 119 earlier Solid/Physics cases passed across 17 files (`createPhysicalHullShapeFactory.ts`, `AutoMovieGeometryPhysicalHull.test.ts`): shares one factory-scoped identity rotation, documents `factory.hull` as a result property that revalidates live `record.points` against a closure-owned snapshot (`<= 3 * n` reads per preparation, `0` during probes, `builds === 2` for `[1, 2, 1]` edit/undo, `0` when retained and valid), and isolates already-prepared readers across live point edits.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHull.ts#AutoMovieGeometryPhysicalHull.IShapeFactory.offset

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IShapeFactory.offset` computes the placement displacement `a() - b()` from two position providers on a hull shape factory so hull builders share one consistent subtraction helper.

Earlier checks passed in `src/physics/collision/AutoMovieGeometryPhysicalHull.test.ts` (earlier Geometry suite, 6338/6338 passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; evaluates `a()` and `b()` once and subtracts their three coordinates directly.
- Shape construction: Reviewed and inapplicable; vector subtraction helper.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed; ordinary binary64 subtraction.
- Approximation: Reviewed and inapplicable; exact subtraction.

All 26 earlier Geometry cases passed after four baseline failures (fixed duplicate hull build 3->2, shifted flat/edge table fetch, affine capsule snapshot, and zero-tolerance origin SDF normal; verified direct nearest ULP face/edge/corner, flat refusal, 8/16 cold vs prepared reads, aliasing, tables, edit/undo/fresh parity, affine snapshots, SDF probe counts, and cylinder reach in `src/physics/collision/AutoMovieGeometryPhysicalHull.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless helper with no caches. An earlier source audit of `packages/geometry/src/physics/collision/AutoMovieGeometryPhysicalHull.ts` found zero global, WeakMap, input-attached, or argument-passed caches. All 26 earlier Geometry cases passed after four baseline failures (fixed duplicate hull build 3->2, shifted flat/edge table fetch, affine capsule snapshot, and zero-tolerance origin SDF normal; verified direct nearest ULP face/edge/corner, flat refusal, 8/16 cold vs prepared reads, aliasing, tables, edit/undo/fresh parity, affine snapshots, SDF probe counts, and cylinder reach in `src/physics/collision/AutoMovieGeometryPhysicalHull.test.ts`).

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHull.ts#AutoMovieGeometryPhysicalHull.IShapeFactory.shape

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IShapeFactory.shape` assembles an `IAutoMoviePhysicalShape` hull collider at `position` with the factory's shared identity rotation and optional prebuilt `hull` (`IAutoMoviePhysicalHullFaces.IHull`).

Earlier checks passed in `src/physics/collision/AutoMovieGeometryPhysicalHull.test.ts` (earlier Geometry suite, 6338/6338 passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; attaches caller-supplied prebuilt `hull` when provided so repeated or mirrored/shifted shapes avoid rerunning supporting-plane extraction.
- Shape construction: Reviewed; builds hull descriptor record without copying `points` unnecessarily.
- Spatial queries: Reviewed and inapplicable; collider record builder.
- Coupling: Reviewed; integrates cleanly with `AutoMovieGeometryPhysicalHullFaces.{copyHull,shiftHull,mirrorHull}`.
- Numerical decisions: Reviewed; exact record construction.
- Approximation: Reviewed and inapplicable; exact descriptor assembly.

All 26 earlier Geometry cases passed after four baseline failures (fixed duplicate hull build 3->2, shifted flat/edge table fetch, affine capsule snapshot, and zero-tolerance origin SDF normal; verified direct nearest ULP face/edge/corner, flat refusal, 8/16 cold vs prepared reads, aliasing, tables, edit/undo/fresh parity, affine snapshots, SDF probe counts, and cylinder reach in `src/physics/collision/AutoMovieGeometryPhysicalHull.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless builder reusing the factory's identity rotation and optional prebuilt `hull` without hidden global caches. An earlier source audit of `packages/geometry/src/physics/collision/AutoMovieGeometryPhysicalHull.ts` found zero global, WeakMap, input-attached, or argument-passed caches. All 26 earlier Geometry cases passed after four baseline failures (fixed duplicate hull build 3->2, shifted flat/edge table fetch, affine capsule snapshot, and zero-tolerance origin SDF normal; verified direct nearest ULP face/edge/corner, flat refusal, 8/16 cold vs prepared reads, aliasing, tables, edit/undo/fresh parity, affine snapshots, SDF probe counts, and cylinder reach in `src/physics/collision/AutoMovieGeometryPhysicalHull.test.ts`).

- satisfied: true
