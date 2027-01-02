# src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts#AutoMovieGeometrySolidQuaternion.fromAxisAngle

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`fromAxisAngle` forwards axis components and degrees to `src/internal/rotation/readAxisAngleScalars.ts#readAxisAngleScalars`, returning a unit quaternion tuple `(x,y,z,w)`. It owns shared scalar axis-angle conversion in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only one unit quaternion is requested; axis norm, half-angle sine/cosine and scaling are computed once.
- Shape construction: Inapplicable; rotation value only.
- Spatial queries: Inapplicable; direct formula.
- Coupling: Axis length normalization and half-angle trigonometric terms are coupled; a zero axis yields no turn (identity) as documented.
- Numerical decisions: Binary64 half-angle sin/cos and normalized axis arithmetic in `readAxisAngleScalars.ts`.
- Approximation: Exact rotation conversion in binary64; no approximation beyond rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh tuple per call, no cache.
- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts#AutoMovieGeometrySolidQuaternion.multiply

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`multiply` forwards two quaternion tuples to `src/internal/rotation/readQuaternionProduct.ts#readQuaternionProduct`, returning the Hamilton product `p q` (right acts first). It owns shared quaternion multiplication in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only one quaternion tuple is requested; sixteen component products combined into four sums.
- Shape construction: Inapplicable; rotation value only.
- Spatial queries: Inapplicable; direct arithmetic.
- Coupling: All four components share the Hamilton formula and product ordering (`p q`).
- Numerical decisions: Binary64 component arithmetic in `readQuaternionProduct.ts`.
- Approximation: Exact Hamilton product in binary64; no approximation beyond rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh tuple per call.
- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts#AutoMovieGeometrySolidQuaternion.rotate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`rotate` forwards quaternion components and vector components to `src/internal/rotation/readRotatedVectorScalars.ts#readRotatedVectorScalars` with `recoverVectorRotation`, returning the rotated vector tuple. It owns shared quaternion vector rotation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One rotated triple is requested; quaternion-based rotation formula with vector-recovery handling.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; direct arithmetic.
- Coupling: Unit quaternion components and vector components are coupled in the quaternion sandwich formula; `recoverVectorRotation` handles the recovery path for scale/underflow according to the shared helper.
- Numerical decisions: Binary64 quaternion vector rotation in `readRotatedVectorScalars.ts`.
- Approximation: Exact rotation for the supplied unit quaternion in binary64; no approximation beyond rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh tuple per call, no cache.
- satisfied: true
