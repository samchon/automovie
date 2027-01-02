# src/physics/dynamics/AutoMovieGeometryPhysicalInertiaTensor.ts#AutoMovieGeometryPhysicalInertiaTensor.prepareCompute

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareCompute` delegates to `src/internal/physical-inertia/preparePhysicalInertiaTensor.ts#preparePhysicalInertiaTensor`, preparing the one engine sum of `R diag(I) Rᵀ + m(|d|²E - d dᵀ)` about a supplied point. It is an explicitly requested standalone mass-property query for rigid parts of any admitted mass and shape; no shape is built.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the part centres and principal frames, the common frame tensor and the point of summation are produced.
- Shape construction: No shape is constructed; each part contributes its prescribed mass and principal inertia.
- Spatial queries: No spatial query is performed.
- Coupling: Parallel-axis terms and rotated principal tensors are summed in one operation so all consumers share the same inertia tensor.
- Numerical decisions: All terms are computed in binary64; zero moments are admitted for point masses and caller-admitted inputs define validity.
- Approximation: The parallel-axis theorem is exact for rigid bodies; no approximation is introduced.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned closure captures the supplied parts once and reuses their mass and inertia data across tensor queries for different placements; no hidden module cache is used.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPhysicalInertiaTensor.ts#AutoMovieGeometryPhysicalInertiaTensor.prepareSpin

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSpin` delegates to `src/internal/physical-inertia/preparePhysicalInertiaSpin.ts#preparePhysicalInertiaSpin`, preparing the intrinsic angular momentum reader `I R ω` about one part's own centre. It is an explicit standalone angular-momentum query; mass and position do not enter and no shape is constructed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the principal moments needed for angular momentum are captured, and each call returns momentum in the common frame.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: The part's principal frames are rotated into the common frame with the caller's rotation in one step.
- Numerical decisions: Multiplication by the principal diagonal and rotation use binary64 quaternion/vector arithmetic; caller admits inputs.
- Approximation: No approximation beyond binary64 arithmetic is introduced.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader reads the part's principal moments once at preparation and reuses them across angular-velocity probes without mutating the part or using a global cache.

- satisfied: true
