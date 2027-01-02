# src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts#AutoMovieGeometryPhysicalShapeRay.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` delegates to `src/internal/physical-shape/ray/preparePhysicalShapeCast.ts#preparePhysicalShapeCast`, reading one collider once and returning casts for each pose. Entry is computed from box and hull planes or ball and capsule quadratics for every collider kind, with no tolerance or step count; no mass or volume is computed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the pose-to-cast closure for the supplied collider is prepared.
- Shape construction: The collider geometry is partitioned into planes, planes/hulls or quadratic surfaces once at preparation.
- Spatial queries: Each cast solves the ray against prepared boundary primitives, returning the first contact within reach or undefined.
- Coupling: Collider division and ray solver are coupled in the prepared closure so shape-specific exact equations own the cast.
- Numerical decisions: Analytic intersection decisions use exact entry equations for planes and quadratics; no tolerance decides contact distance.
- Approximation: No approximation is used for box, hull, ball or capsule rays; no step refinement exists.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The collider is read once during preparation and reused by every pose cast; no per-call rebuild or hidden cache beyond the returned closure occurs.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts#AutoMovieGeometryPhysicalShapeRay.ISurface.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`ISurface.read` declares reading the outermost surface point of a body in a direction; `src/internal/physical-shape/ray/preparePhysicalShapeSurface.ts#preparePhysicalShapeSurface` implements it over each carried shape. It covers every closed shape and reports unsupported shapes through `without`; no mass or volume is computed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the outermost surface point, its shape id, distance and outward normal are produced.
- Shape construction: Each shape's planes and faces are read during preparation without constructing a new body shape.
- Spatial queries: The reader finds the ordered outermost point along the direction across shapes, treating tangent and start-on-surface as hits and excluding surfaces behind the start.
- Coupling: The surface search couples all carried shapes by comparing candidate distances so the outermost point wins across shape kinds.
- Numerical decisions: Each shape reads a closed set without allowance; a caller tolerance is applied only on a miss by the caller.
- Approximation: Results follow each shape's exact boundary query; unsupported shapes are named in `without` rather than approximated as clear.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Preparation reads shapes once and retains them in the returned reader; the first read computes the point and normal without rebuilding the body across later probes.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts#AutoMovieGeometryPhysicalShapeRay.prepareSurface

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSurface` delegates to `src/internal/physical-shape/ray/preparePhysicalShapeSurface.ts#preparePhysicalShapeSurface`, collecting shapes with surfaces and naming those without; it throws a RangeError when none has a surface, returns a surface for an empty body, and handles every shape mix. It computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the prepared outer-surface reader plus the `without` list of surface-less shapes is produced.
- Shape construction: Each shape's surface primitives are prepared once from its supplied geometry.
- Spatial queries: The returned `read` selects the outermost hit in the requested direction across the prepared shapes.
- Coupling: Per-shape preparation and the cross-shape candidate comparison are coupled so `without` reflects only genuinely surface-less shapes.
- Numerical decisions: Each shape query is exact to its boundary; no blanket tolerance is used.
- Approximation: No shape with a surface is approximated as absent; surface-less shapes are excluded explicitly with reasons.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Shapes are read once in preparation and the returned reader reuses the prepared primitives on every call; no hidden global cache is created.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts#AutoMovieGeometryPhysicalShapeRay.prepareCylinder

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareCylinder` delegates to `src/internal/physical-shape/ray/prepareCylinderCast.ts#prepareCylinderCast`, preparing exact ray casts against a finite cylinder with flat ends from its endpoints and positive radius. It handles any valid cylinder and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the cylinder cast function is produced.
- Shape construction: The cylinder axis, length and radius are captured once for intersection equations.
- Spatial queries: Each cast intersects the ray with the lateral quadric and flat end planes, selecting the first contact and outward normal.
- Coupling: Lateral and cap tests are coupled in one cast so the earliest valid hit across both wins.
- Numerical decisions: Entry distances are solved analytically in binary64; flat ends and lateral surface are distinguished exactly.
- Approximation: No approximation is used; the cylinder boundary is exactly represented.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The cylinder is read once at preparation; the returned cast closure reuses its constants without rebuilding or global caching.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts#AutoMovieGeometryPhysicalShapeRay.cast

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`cast` delegates to `src/internal/physical-shape/ray/castPhysicalShapeRay.ts#castPhysicalShapeRay`, sphere-tracing a supplied signed-distance field reader to its first surface within reach and tolerance, returning the hit point, normal and sample. It applies to any field callback and computes no mass or volume.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the first traced hit within tolerance and reach, with normal and sample, is produced.
- Shape construction: No shape is constructed; the caller's field reading supplies signed distances.
- Spatial queries: Sphere tracing advances by field distance, stops on tolerance contact, and evaluates six additional samples for a central-difference normal.
- Coupling: Step size is coupled to the caller's field distance; a start inside or at negative distance hits immediately at zero travel.
- Numerical decisions: Tolerance defines touching; the tracer raises when the field requires a step smaller than binary64 travel can represent.
- Approximation: The returned distance lies within tolerance and reach; the normal uses central differences so it approximates the field gradient at the hit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call traces the supplied field directly with no retained cache; samples are read fresh at each stepped point and reused only for the six normal offsets of the accepted hit.

- satisfied: true
