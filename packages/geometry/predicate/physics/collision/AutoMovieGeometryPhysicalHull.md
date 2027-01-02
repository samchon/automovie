# src/physics/collision/AutoMovieGeometryPhysicalHull.ts#AutoMovieGeometryPhysicalHull.prepareNearest

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`AutoMovieGeometryPhysicalHull.prepareNearest` forwards the hull point set and optional `details` flag to `src/internal/convex-hull/physical-hull/prepareReadPhysicalHullPoint.ts#prepareReadPhysicalHullPoint`, returning a signed-distance reader in scalar mode or a full contact reader in default mode. It covers every hull spanning a volume and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Scalar mode computes distance only; full mode adds the closest surface point and outward unit normal, and no other property.
- Shape construction: Hull planes, loops and edges are flattened once per hull preparation; the convex hull itself is read from supplied points.
- Spatial queries: Queries project inside points to the closest face plane and outside points to facing faces or their edges, using the prepared planes without rescanning all faces.
- Coupling: Plane and edge preparation is coupled to the returned closure so each probe reuses the oriented boundary.
- Numerical decisions: Signed distance is negative inside and uses binary64 plane evaluation; a point set spanning no volume is refused when read.
- Approximation: Results are exact relative to the convex hull planes derived from the supplied points; no tolerance smoothing is added beyond hull construction.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned reader retains the already-flattened hull planes and loops across probes, so repeated reads do not rebuild them; no module-level cache exists.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHull.ts#AutoMovieGeometryPhysicalHull.createShapeFactory

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`createShapeFactory` delegates to `src/internal/physical-shape/hull/createPhysicalHullShapeFactory.ts#createPhysicalHullShapeFactory`, opening a group of hull constructors that share one identity rotation. It accepts no geometry-specific input and computes no volume or mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the factory with its shared identity rotation and constructors is produced.
- Shape construction: Constructors build hull shapes from supplied points at a chosen position with the shared rotation; the factory itself builds nothing.
- Spatial queries: No spatial query is performed.
- Coupling: The shared rotation couples all constructed hulls so their placing offsets share one identity orientation.
- Numerical decisions: The identity rotation is exact `(0, 0, 0, 1)`; offsets subtract supplied vectors in binary64.
- Approximation: No approximation is introduced by the factory.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call opens an independent factory; its shared rotation is reused by the shapes it creates without any global state.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHull.ts#AutoMovieGeometryPhysicalHull.IShapeFactory.offset

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IShapeFactory.offset` declares the vector subtraction `a() - b()` for placing a hull within the factory group; its implementation `src/internal/physical-shape/hull/createPhysicalHullShapeFactory.ts#createPhysicalHullShapeFactory` evaluates both supplied closures and subtracts them. It handles any position pair and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the placement difference vector is produced.
- Shape construction: No shape is constructed; each closure supplies one vector.
- Spatial queries: No spatial query is performed.
- Coupling: Evaluating both closures in one operation couples the hull offset to its source points.
- Numerical decisions: Component subtraction is exact binary64 arithmetic.
- Approximation: No approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The method calls the supplied closures per invocation with no cache or retained state; the factory stores only its shared rotation.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHull.ts#AutoMovieGeometryPhysicalHull.IShapeFactory.shape

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IShapeFactory.shape` declares hull creation with an id, material, position, points and optional prebuilt hull; `src/internal/physical-shape/hull/createPhysicalHullShapeFactory.ts#createPhysicalHullShapeFactory` builds the physical shape using the group's shared rotation. It covers every hull point set and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the physical hull shape record is produced.
- Shape construction: Points are carried with the requested position and shared rotation; a supplied hull record is reused directly instead of rebuilding faces.
- Spatial queries: No spatial query is performed during construction.
- Coupling: Shared rotation couples the shape's transform to sibling hulls, and supplied hull reuse couples construction to existing face data.
- Numerical decisions: Rotation and position are stored as supplied without tolerance alteration.
- Approximation: No approximation is introduced; hull face construction is delegated to the hull builder when absent.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The method builds one shape per call and reuses the factory rotation; a caller-supplied hull record avoids recomputation and no hidden cache is created.

- satisfied: true
