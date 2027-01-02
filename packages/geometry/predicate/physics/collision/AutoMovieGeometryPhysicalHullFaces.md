# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.build

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`build` forwards a point set and lazy-table flag to `src/internal/convex-hull/physical-hull/buildPhysicalHullFaces.ts#buildPhysicalHullFaces`, extracting supporting planes through three points, grouping points within tolerance onto flat faces and ordering loops, or returning no face for a set spanning no volume. It handles every admitted hull point set and computes no volume or mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only faces, vertices, vertex mean, radii and deepest point depth are produced, with optional lazy tables.
- Shape construction: Each face plane passes through three points with no point in front; coplanar points within tolerance join one face and their planar hull orders the loop.
- Spatial queries: Each build searches afresh over the supplied points; optional `flat` and `edges` tables install lazy readers rather than eager scans.
- Coupling: Face grouping, loop ordering and summary radii are coupled so vertex mean and outer/inner radii agree with the accepted faces.
- Numerical decisions: The tolerance parameter from the hull builder decides coplanarity; exact orientation predicates certify planar order.
- Approximation: Coplanarity within the builder's tolerance merges nearly flat rings; no other approximation exists and degenerate volume yields no face.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call searches afresh as documented; lazy tables are retained on the returned hull record so later queries reuse them without rebuilding. No global cache exists.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.copyHull

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`copyHull` delegates to `src/internal/convex-hull/physical-hull/copyPhysicalHullFaces.ts#copyPhysicalHullFaces`, reproducing a hull's faces, vertices and summary with fresh lazy tables while never reading source tables. It applies to any valid hull record and computes no physical mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only an independent copy of the hull record and fresh lazy tables is produced.
- Shape construction: Existing faces and vertices are copied without rerunning the supporting-plane search.
- Spatial queries: No spatial query is performed; source lazy tables are deliberately unread.
- Coupling: Copying faces, vertices and summary together keeps the duplicated record consistent.
- Numerical decisions: Copied numeric values are preserved bit-for-bit with no recomputation or tolerance.
- Approximation: No approximation is introduced; the source geometry is copied as-is.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation reuses the source hull's extracted faces instead of rebuilding them, and returns fresh tables so materialization of one copy never affects another; no hidden cache is used.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.mirrorX

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`mirrorX` delegates to `src/internal/convex-hull/physical-hull/mirrorPhysicalHullPoints.ts#mirrorPhysicalHullPoints`, reflecting every supplied point in X by `diag(-1, 1, 1)` into fresh records. It handles any point list and computes no mass or volume.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the reflected point records owned by the caller are produced.
- Shape construction: No hull or shape is built; each point is transformed directly.
- Spatial queries: No spatial query is performed.
- Coupling: The same reflection law is shared with hull mirroring so reflected points and their hull agree.
- Numerical decisions: X is negated exactly and Y, Z are preserved bit-for-bit.
- Approximation: No approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function returns fresh objects without mutating its input and retains no cache.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.shift

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`shift` delegates to `src/internal/convex-hull/physical-hull/shiftPhysicalHullPoints.ts#shiftPhysicalHullPoints`, subtracting an offset from every supplied point into fresh records. It covers all point lists and offsets and computes no physical property.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the translated point records are produced.
- Shape construction: No shape is constructed; each point is subtracted by the offset.
- Spatial queries: No spatial query is performed.
- Coupling: Translation shares one offset subtraction across all points so corresponding hull shifting stays consistent.
- Numerical decisions: Each coordinate uses binary64 subtraction against the same offset components.
- Approximation: No approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Input points are not mutated and no cached state exists; every call returns fresh translated points.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.shiftHull

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`shiftHull` delegates to `src/internal/convex-hull/physical-hull/shiftPhysicalHullFaces.ts#shiftPhysicalHullFaces`, translating a built hull record by `-by` without rerunning hull extraction and returning fresh lazy plane and edge tables. It handles any hull record and computes no volume or mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the translated hull record with fresh lazy tables is produced.
- Shape construction: Existing faces and vertices are translated in place in the copy; supporting planes are shifted consistently.
- Spatial queries: No spatial query is performed.
- Coupling: Vertex and plane offsets are coupled so the shifted faces still pass through the translated vertices.
- Numerical decisions: Binary64 subtraction is applied componentwise to vertices and plane offsets.
- Approximation: No approximation is introduced beyond the existing hull representation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation reuses the source's computed hull instead of rebuilding faces and clears source lazy tables by returning fresh ones; no global cache exists.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.mirrorHull

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`mirrorHull` delegates to `src/internal/convex-hull/physical-hull/mirrorPhysicalHullFaces.ts#mirrorPhysicalHullFaces`, deriving the hull of X-reflected points from the source hull while preserving face order and tolerance, reflecting normals and reversing loops. It requires the reflected points in source order and raises a RangeError for a missing reflected corner; no mass or volume is computed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the mirrored hull record is produced.
- Shape construction: Faces and loops are derived from the source hull and reflected points, with loops rewound to start at the corner where `build` starts for the reflected normal.
- Spatial queries: No spatial query is performed.
- Coupling: Reflected points and source hull are coupled by corner correspondence; missing correspondence is refused rather than guessed.
- Numerical decisions: Normals are reflected exactly in X and face tolerances stay those of the source record.
- Approximation: No new approximation is added; the derived hull inherits the source hull's tolerance and face tessellation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation reuses the source hull's faces instead of rerunning hull extraction and returns a fresh record; no global cache is used.

- satisfied: true
