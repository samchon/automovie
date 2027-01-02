# src/math/algebra/AutoMovieGeometryTolerance.ts#AutoMovieGeometryTolerance.rotationErrorDegrees

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`rotationErrorDegrees` forwards two quaternions to `src/internal/visual-tolerance/measureRotationError.ts#measureRotationError` and converts with `RAD2DEG`, returning the shortest orientation error in degrees. It owns shared rotation-error measurement in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the angular error in degrees is requested; one quaternion product and atan2 evaluation.
- Shape construction: Inapplicable; no geometric shape is constructed.
- Spatial queries: Inapplicable; no spatial search structure is used.
- Coupling: The actual-expected conjugate product couples vector and scalar parts in `2*atan2` so equal and antipodal quaternions evaluate to zero without normalization; directionless input yields NaN.
- Numerical decisions: Binary64 atan2 and degree conversion in `measureRotationError.ts`/`RAD2DEG`.
- Approximation: Exact angular formula in binary64; NaN is returned for quaternions with no direction rather than a fabricated angle.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache or retained state.
- satisfied: true

# src/math/algebra/AutoMovieGeometryTolerance.ts#AutoMovieGeometryTolerance.withinRotation

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`withinRotation` forwards two quaternions and optional degrees limit to `src/internal/visual-tolerance/fitsRotationTolerance.ts#fitsRotationTolerance`, checking the shortest error against the canonical policy bound. It owns visual rotation tolerance checks in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only a Boolean tolerance decision is requested; one rotation-error evaluation.
- Shape construction: Inapplicable; no geometric shape is constructed.
- Spatial queries: Inapplicable; no spatial search structure is used.
- Coupling: The measured shortest error and requested limit are coupled to canonical `POLICY.maxRotationDegrees`; overrides above the policy are rejected as false.
- Numerical decisions: Binary64 comparison against the 0.5-degree policy value in `fitsRotationTolerance.ts`.
- Approximation: Enforces the canonical inclusive final-output bound; relaxed overrides are refused rather than approximated.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache or retained state.
- satisfied: true

# src/math/algebra/AutoMovieGeometryTolerance.ts#AutoMovieGeometryTolerance.positionError

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`positionError` forwards two points to `src/internal/vectors/vector3/distance.ts#distance`, returning Euclidean displacement. It owns shared position-error measurement in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only Euclidean distance is requested; component differences and a norm.
- Shape construction: Inapplicable; no geometric shape is constructed.
- Spatial queries: Inapplicable; no spatial search structure is used.
- Coupling: Differences combine through the shared vector distance norm.
- Numerical decisions: Binary64 distance arithmetic in `internal/vectors/vector3/distance.ts`.
- Approximation: Exact Euclidean distance in binary64.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache or retained state.
- satisfied: true

# src/math/algebra/AutoMovieGeometryTolerance.ts#AutoMovieGeometryTolerance.positionTolerance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`positionTolerance` forwards reference/characteristic extents and optional relative limit to `src/internal/visual-tolerance/relativeTolerance.ts#relativeTolerance`, returning the inclusive absolute bound or NaN. It owns shared positional tolerance computation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One absolute tolerance or NaN is requested; constant-size policy and ratio checks.
- Shape construction: Inapplicable; no geometric shape is constructed.
- Spatial queries: Inapplicable; no spatial search structure is used.
- Coupling: Reference and optional fallback extent are coupled to the relative ratio and canonical `POLICY.maxRelativePosition`; a zero reference requires positive `characteristicExtent` and overrides may only tighten.
- Numerical decisions: Binary64 multiplication and policy comparison in `relativeTolerance.ts`/`VISUAL_APPROXIMATION_POLICY.ts`.
- Approximation: Uses the canonical inclusive relative bound; invalid or loose requests return NaN rather than relaxing the policy.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache or retained state.
- satisfied: true

# src/math/algebra/AutoMovieGeometryTolerance.ts#AutoMovieGeometryTolerance.withinPosition

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`withinPosition` combines point distance and `positionTolerance` for actual/expected points, reference extent and optional settings, returning an inclusive Boolean. It owns positional tolerance checks in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the Boolean bound check is requested; one distance and one tolerance evaluation.
- Shape construction: Inapplicable; no geometric shape is constructed.
- Spatial queries: Inapplicable; no spatial search structure is used.
- Coupling: Measured distance is coupled to `positionTolerance` derived from the reference extent and policy.
- Numerical decisions: Binary64 distance comparison in `AutoMovieGeometryTolerance.ts` with helpers.
- Approximation: Canonical inclusive relative bound; invalid references produce a false NaN comparison rather than a weaker check.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache or retained state.
- satisfied: true

# src/math/algebra/AutoMovieGeometryTolerance.ts#AutoMovieGeometryTolerance.sizeTolerance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`sizeTolerance` forwards reference size, optional characteristic extent and limit to `src/internal/visual-tolerance/relativeTolerance.ts#relativeTolerance` using absolute reference size, returning the inclusive bound or NaN. It owns shared size tolerance computation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One absolute size bound or NaN is requested; constant-size policy checks.
- Shape construction: Inapplicable; no geometric shape is constructed.
- Spatial queries: Inapplicable; no spatial search structure is used.
- Coupling: Absolute reference size, zero fallback and canonical `POLICY.maxRelativeSize` are coupled; overrides may only tighten.
- Numerical decisions: Binary64 arithmetic and policy comparison in `relativeTolerance.ts`/`VISUAL_APPROXIMATION_POLICY.ts`.
- Approximation: Uses the canonical inclusive relative bound; invalid or loose requests return NaN.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache or retained state.
- satisfied: true

# src/math/algebra/AutoMovieGeometryTolerance.ts#AutoMovieGeometryTolerance.withinSize

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`withinSize` combines absolute size difference with `sizeTolerance`, returning an inclusive Boolean. It owns size tolerance checks in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the Boolean size check is requested; one absolute difference and tolerance evaluation.
- Shape construction: Inapplicable; no geometric shape is constructed.
- Spatial queries: Inapplicable; no spatial search structure is used.
- Coupling: Absolute size difference is coupled to the relative tolerance derived from expected size and policy.
- Numerical decisions: Binary64 comparison in `AutoMovieGeometryTolerance.ts` with helpers.
- Approximation: Canonical inclusive relative bound; invalid expectations yield false through NaN.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache or retained state.
- satisfied: true
