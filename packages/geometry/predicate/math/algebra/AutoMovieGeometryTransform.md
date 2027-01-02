# src/math/algebra/AutoMovieGeometryTransform.ts#AutoMovieGeometryTransform.identity

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`identity` forwards to `src/internal/rigid-transforms/transform.ts#identity`, returning a fresh transform with zero translation, identity rotation and unit scale. It owns transform record construction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the identity transform record is requested; constant-size allocation.
- Shape construction: Inapplicable; no geometric shape is constructed.
- Spatial queries: Inapplicable; no spatial search structure is used.
- Coupling: Translation, rotation and unit scale fields are coupled by the identity transform definition.
- Numerical decisions: Exact zero and identity binary64 fields.
- Approximation: No approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh record per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryTransform.ts#AutoMovieGeometryTransform.of

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`of` forwards translation, rotation and optional scale to `src/internal/rigid-transforms/transform.ts#of`, retaining supplied records by reference and creating fresh unit scale when omitted. It owns transform record assembly in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One transform record is requested; constant-size assembly without copying supplied records.
- Shape construction: Inapplicable; no geometric shape is constructed.
- Spatial queries: Inapplicable; no spatial search structure is used.
- Coupling: Translation, rotation and optional scale are coupled by reference; an omitted scale creates fresh `(1,1,1)`.
- Numerical decisions: Exact field assignment with no arithmetic beyond unit vector creation.
- Approximation: No approximation; supplied records are retained as-is.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh wrapper record per call while retaining explicit supplied records, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryTransform.ts#AutoMovieGeometryTransform.facing

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`facing` forwards at/out and optional along to `src/internal/rigid-transforms/transform.ts#facing`, building a unit-scale frame with +Y along `out` and +X made square to it. It owns facing-frame construction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One frame transform is requested; direction normalization, basis construction and rotation extraction.
- Shape construction: Inapplicable; a frame record is built, not a surface shape.
- Spatial queries: Inapplicable; no spatial search structure is used.
- Coupling: +Y, +X and the implied +Z basis are coupled through orthonormalization; zero directions or parallel `out`/`along` throw, and equal `out` uses a deterministic perpendicular when `along` is omitted.
- Numerical decisions: Binary64 normalization/cross/orthonormalization in `transform.ts`.
- Approximation: No approximation beyond binary64 arithmetic; deterministic basis choice for omitted `along`.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh transform per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryTransform.ts#AutoMovieGeometryTransform.axis

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`axis` forwards a transform rotation and axis name to `src/internal/rigid-transforms/transform.ts#axis`, returning the unit direction of the named axis in parent space. It owns frame-axis direction readback in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One unit axis vector is requested; rotates the selected basis direction by the frame rotation.
- Shape construction: Inapplicable; no geometric shape is constructed.
- Spatial queries: Inapplicable; no spatial search structure is used.
- Coupling: The selected named axis is coupled to the frame rotation; translation and scale are excluded as a direction.
- Numerical decisions: Binary64 quaternion rotation in `transform.ts`.
- Approximation: No approximation beyond binary64 rotation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh vector per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryTransform.ts#AutoMovieGeometryTransform.compose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`compose` forwards parent and child transforms to `src/internal/rigid-transforms/transform.ts#compose`, returning the child frame in parent space using the parent's rotation/translation while retaining the child's scale. It owns transform composition in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One composed transform is requested; one quaternion product, rotated translation and addition.
- Shape construction: Inapplicable; no geometric shape is constructed.
- Spatial queries: Inapplicable; no spatial search structure is used.
- Coupling: Parent rotation/translation and child translation/rotation are coupled, while child scale is retained and parent scale deliberately excluded as documented.
- Numerical decisions: Binary64 quaternion and vector composition in `transform.ts`.
- Approximation: No approximation beyond binary64 arithmetic.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh transform per call, no cache.
- satisfied: true
