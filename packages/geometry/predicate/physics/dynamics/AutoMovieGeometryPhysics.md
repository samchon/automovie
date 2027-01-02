# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.prepareSubmergedVolume

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSubmergedVolume` delegates to `src/internal/submersion/prepareSubmergedVolume.ts#prepareSubmergedVolume`, binding a requested solid for exact plane cuts by height and unit normal, returning null for terrain and open meshes. It handles every closed solid kind and computes volume only because the standalone submerged-volume query explicitly requests it; no mass or inertia is calculated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the arms and the plane-cut volume interval with optional height/normal partials are produced on demand.
- Shape construction: Solid geometry is specialized once into closed half-space cut formulas rather than tessellated per query.
- Spatial queries: Each `below` call evaluates the cut in the solid's local frame using the supplied plane and origin height.
- Coupling: The bound solid and cut law are coupled in the prepared closure; exact cuts are provided per solid kind so lower and upper bounds coincide.
- Numerical decisions: Volumes and partials are evaluated in binary64 with exact constants per primitive; nonfinite or outside-range values propagate as documented.
- Approximation: The operation states every solid has an exact cut with equal bounds; no numerical integration or tessellation approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The solid is read and specialized once at preparation and reused across repeated `below` probes without rebuilding; no hidden module cache exists.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.projectedTriangleCover

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`projectedTriangleCover` delegates to `src/internal/submersion/projectedTriangleCover.ts#projectedTriangleCover`, measuring the common area of two projected triangles in the XZ plane with optional corner partials. It accepts every valid triangle pair and computes only the requested area and gradients, with no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the common area in square metres and optional X/Z gradients for moving corners are produced.
- Shape construction: Clipping is performed directly on the two projected triangles without building meshes.
- Spatial queries: No spatial query is performed; projected overlap is a planar polygon clip.
- Coupling: Area and gradients are produced by the same clipped-edge integration so derivatives agree with the value.
- Numerical decisions: Coincident edges contribute half weight; clipping that exceeds binary64 returns Infinity as documented.
- Approximation: The planar clip is exact for linear edges; no tolerance or polygon simplification is applied.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The calculation is per call with no retained intermediate geometry or cache beyond transient clip buffers.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.listGroundCorners

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`listGroundCorners` delegates to `src/internal/surface-gap/listGroundCorners.ts#listGroundCorners`, triangulating a ground geometry before clearance-tree construction, returning null for a rule without a face and reporting uncovered parts to the listener. It serves every ground geometry and computes no mass or volume.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the ground triangle list and uncovered-region findings are produced.
- Shape construction: The ground's planar or lattice faces are triangulated according to its geometry kind; no collision tree is built.
- Spatial queries: Face sampling locates triangles across the ground domain without pruning against a tree.
- Coupling: Ground rule evaluation and triangulation are coupled so listener findings correspond to actual uncovered faces.
- Numerical decisions: Triangulation and height evaluation use binary64 plane or lattice interpolation as defined per ground kind.
- Approximation: Lattice or curved ground is sampled into triangles at the surface's defined resolution, and the listener hears what triangles do not cover.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call triangulates its supplied ground for the caller's clearance preparation and keeps no cache; the listener receives findings during that one traversal.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.preparePhysicalShapeSegmentDistance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`preparePhysicalShapeSegmentDistance` delegates to `src/internal/physical-shape/query/preparePhysicalShapeDistanceRead.ts#preparePhysicalShapeDistanceRead`, binding a shape and then pose for repeated signed segment clearances with optional endpoint radii. It covers every physical shape kind and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only signed clearance from the placed shape to a segment is produced.
- Shape construction: The shape is read once at binding; pose-dependent placement is applied per query without rebuilding geometry.
- Spatial queries: Each query finds the signed distance from the placed shape to the segment with endpoint taper radii, reusing the prepared shape reader.
- Coupling: Shape specialization and pose transform are coupled in the returned closure so all queries on a pose share placement.
- Numerical decisions: Signed distance follows the exact shape support formulas; taper radii are binary64 interpolations along the segment.
- Approximation: No approximation beyond the shape's own analytic or hull representation is introduced.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The shape is read once at preparation and reused across poses and segments; no cache exists outside the returned handle.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.preparePhysicalShapeBounds

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`preparePhysicalShapeBounds` delegates to `src/internal/physical-bounds/preparePhysicalShapeBounds.ts#preparePhysicalShapeBounds`, binding a shape for world-axis bounds per pose with optional outward placement error. It handles every shape kind and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only world bounds for the supplied pose are computed.
- Shape construction: The shape's local support is prepared once; bounds combine local extents with pose orientation.
- Spatial queries: Bounds are computed directly from the shape's oriented extents without traversing other geometry.
- Coupling: Local bounds and pose rotation are coupled to yield outward-rounded world intervals for pruning.
- Numerical decisions: Bounds are rounded outward as documented, and optional placement error enlarges the enclosure.
- Approximation: Bounds are conservative enclosures rather than tight exact projections; outward rounding guarantees no shape lies outside.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The shape is read once at binding and reused across pose queries through the returned closure with no hidden cache.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.preparePhysicalShapeBoundsLowest

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`preparePhysicalShapeBoundsLowest` delegates to `src/internal/physical-bounds/preparePhysicalShapeBoundsLowest.ts#preparePhysicalShapeBoundsLowest`, binding one shape for its least world Y across poses. It covers every shape kind and computes no mass or volume.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the least world Y of the placed shape is produced.
- Shape construction: The supporting local vertices or formulas are prepared once for the shape.
- Spatial queries: Each pose transforms the relevant support points and takes the minimum height analytically.
- Coupling: Local support and pose rotation are coupled so the minimum matches the transformed shape.
- Numerical decisions: The minimum is taken in binary64 over transformed support values without tolerance.
- Approximation: The value is exact for the shape's analytic or polyhedral representation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The shape is read once at preparation and its support reused through the returned closure; no global cache exists.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.combineMassProperties

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`combineMassProperties` delegates to `src/internal/physical-mass-properties/combineMassProperties.ts#combineMassProperties`, combining supplied masses, centres and principal tensors in one frame into total mass, center of mass and principal inertia. It is an explicitly requested standalone mass-property query for any admitted part list and constructs no shapes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the combined mass properties in the common frame are produced.
- Shape construction: No shape is constructed; each part's precomputed properties are combined directly.
- Spatial queries: No spatial query is performed.
- Coupling: Center-of-mass averaging and parallel-axis tensor summation are combined in one operation so mass, centre and tensor agree.
- Numerical decisions: Arithmetic is binary64; an empty list, improper part or unrepresentable total raises an Error as documented.
- Approximation: The combination is exact up to binary64 arithmetic; no approximation is made.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function reads supplied part records once per call with no cache or retained preparation.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.capsuleMass

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`capsuleMass` delegates to `src/internal/physical-mass-properties/capsuleMass.ts#capsuleMass`, integrating a uniform capsule about its center for volume and centroidal moments per kilogram. It is an explicitly requested mass-property query for any positive radius and nonnegative cylindrical half-length, with zero half-length giving a sphere; no shape is built.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the capsule volume and unit moments with Y along its axis are produced.
- Shape construction: No mesh or shape record is built; closed-form sphere and cylinder integrals are evaluated directly.
- Spatial queries: No spatial query is performed.
- Coupling: Volume and moments share the same radius and half-length using exact analytic formulas so sphere/cylinder limits coincide.
- Numerical decisions: Binary64 arithmetic is used; invalid dimensions or unrepresentable results raise RangeError.
- Approximation: Closed-form exact values are used; no tessellation or numerical integration approximation exists.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function performs a direct closed-form computation with no retained state or hidden cache.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.hullFacesMass

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`hullFacesMass` delegates to `src/internal/physical-mass-properties/hullFacesMass.ts#hullFacesMass`, integrating a closed hull's volume, centroid and moments from its known faces and centre. It is an explicitly requested mass-property query covering any hull with positive volume and raises an Error for a hull without volume; it builds no new hull.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the hull mass per unit density, centroid and moments are produced.
- Shape construction: The supplied hull faces are reused directly; no re-tessellation or hull extraction occurs.
- Spatial queries: No spatial query is performed; each face's polygonal decomposition is read in place.
- Coupling: Volume, centroid and inertia integrals share the same triangulated face decomposition so they refer to the same body.
- Numerical decisions: Divergence-theorem integrals use binary64 arithmetic; zero volume is refused rather than returning zero inertia.
- Approximation: Polygonal faces are integrated exactly by their decomposed pieces; no shape approximation is added.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation reads the supplied hull faces once per call with no cache; it reuses the given faces instead of rebuilding hull geometry.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.prepareShapePairContact

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareShapePairContact` delegates to `src/internal/physical-pair-contact/prepareShapePairContact.ts#prepareShapePairContact`, binding two shapes for signed contact queries with an optional inclusive prediction and optional bounds record. It covers every shape pair and computes no mass or volume.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only downward, upward and nearest rounded gaps in metres, plus the contact verdict, are produced.
- Shape construction: Each shape's support or distance structure is prepared once for the pair.
- Spatial queries: Contact tests use the prepared pair support and optional prediction to prune, reporting rounded gaps even when prediction excludes contact.
- Coupling: Pair preparation couples both shapes' representations so gap directions and distances agree.
- Numerical decisions: Gaps and contact are computed in binary64; prediction is inclusive and does not alter the measured rounded gaps.
- Approximation: Bound/support representation matches each shape's admitted geometry; no extra tolerance is hidden.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Both shapes are read once during preparation and reused by repeated contact queries on the returned handle; no hidden cache exists.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.preparePhysicalShapeNearest

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`preparePhysicalShapeNearest` delegates to `src/internal/physical-shape-reads/preparePhysicalShapeNearest.ts#preparePhysicalShapeNearest`, binding a shape and optional taper radii for pose-dependent nearest-point and segment queries. It handles every shape kind and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the nearest point and signed distance result for a pose, point and segment is produced.
- Shape construction: Shape support data is prepared once; pose transforms are applied per query.
- Spatial queries: Point and segment nearest-surface queries evaluate the shape's distance function with optional endpoint taper.
- Coupling: Shape preparation and pose transform are coupled in one closure so both query forms share the shape frame.
- Numerical decisions: Signed distances use analytic or polyhedral shape arithmetic in binary64; taper radii interpolate along the segment.
- Approximation: No approximation beyond the shape's own representation is introduced.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The shape is read once at preparation and reused across poses and queries without rebuilding; no module cache exists.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.preparePhysicalShapeSpan

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`preparePhysicalShapeSpan` delegates to `src/internal/physical-shape-reads/preparePhysicalShapeSpan.ts#preparePhysicalShapeSpan`, binding a shape for its projection interval along a unit world direction at a pose. It applies to every shape kind and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the interval `[least, greatest]` along the direction is produced.
- Shape construction: Shape support features are prepared once for projection.
- Spatial queries: Each query projects the placed shape onto the supplied unit axis using its support function.
- Coupling: Shape support and pose rotation are coupled so the interval matches the placed shape.
- Numerical decisions: Support dot products and endpoints use binary64 arithmetic; the axis is caller-guaranteed unit length.
- Approximation: The projection interval is exact for the shape's admitted geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The shape is prepared once and reused by repeated spans through the returned closure; no global cache exists.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.ISubmergedVolume.below

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`ISubmergedVolume.below` declares the exact cut of a prepared solid by a plane with local unit normal and origin height, returning least and greatest cubic metres and optionally writing height/normal partials. It is implemented by `src/internal/submersion/prepareSubmergedVolume.ts#prepareSubmergedVolume` and explicitly requests volume for buoyancy-like consumers; it computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the cut volume bounds and optional four partials are produced.
- Shape construction: The solid's cut formula is prepared once; each call evaluates it in the solid's local plane.
- Spatial queries: No spatial query is performed; the plane directly parameterizes the cut.
- Coupling: Volume and its partials come from the same analytic cut so derivative slots match the returned volume.
- Numerical decisions: Binary64 analytic expressions are used; every solid kind has exact equal lower and upper bounds as documented.
- Approximation: No approximation is used; exact cuts replace numerical integration.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared solid is reused across `below` calls without re-deriving its cut formulas; the optional gradient array is written in place with no retained cache.

- satisfied: true
