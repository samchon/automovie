# src/physics/dynamics/AutoMovieGeometryPhysicalInertiaTensor.ts#AutoMovieGeometryPhysicalInertiaTensor.prepareCompute

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the single parallel-axis composite inertia tensor evaluator (`sum(R diag(I) R^T + m (|d|^2 E - d d^T))`) in `src/internal/physical-inertia/preparePhysicalInertiaTensor.ts` so mass aggregation, drive-inertia queries, and Physics dynamics sum rotated principal tensors identically without caller-specific rules. Earlier checks passed against hand-derived rational independent tensors (`[[642,84,24],[84,379,60],[24,60,500]]/169` plus parallel-axis shift), unrelated rigid shapes (rod, plate, triaxial block) across `1e-2..1e2`, empty assemblies, point masses, accessor snapshots, mutation isolation, and nonfinite propagation in `src/physics/dynamics/AutoMovieGeometryPhysicalInertiaTensor.test.ts` (123 earlier Space cases passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `preparePhysicalInertiaTensor.ts`; snapshots static part masses and principal moments once during preparation (verified via mutating getter `moment = 2 -> 100` in `AutoMovieGeometryPhysicalInertiaTensor.test.ts:62-82`) so each pose query transforms only rotated inertia columns and parallel-axis displacements without rebuilding part geometry or volumes.
- Shape construction: Reviewed and inapplicable; rigid-body mass-property aggregation.
- Spatial queries: Reviewed and inapplicable; linear sum over parts.
- Coupling: Reviewed and applied in closed form (`R diag(I) R^T + m (|d|^2 E - d d^T)`), supporting point masses with zero principal moments.
- Numerical decisions: Reviewed and applied; matches independent exact rational tensor entries to `<= 1e-12`, preserves symmetry across scales `1e-2..1e2`, and propagates nonfinite centres identically with `prepareSpin` (`AutoMovieGeometryPhysicalInertiaTensor.test.ts`).
- Approximation: Reviewed and inapplicable; exact parallel-axis theorem in binary64.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls; snapshots static part masses and principal moments once at preparation and reuses them across repeated `(placed, about)` pose queries while returning detached rows (`replay[0] !== current[0]`, `AutoMovieGeometryPhysicalInertiaTensor.test.ts:44-49`). Direct tensor summation builds no spatial, loft, winding, or skin index, and firsthand source audit of `preparePhysicalInertiaTensor.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPhysicalInertiaTensor.ts#AutoMovieGeometryPhysicalInertiaTensor.prepareSpin

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing a rigid part's intrinsic angular momentum reader (`L = (R diag(I) R^T) * omega`, in `kg m^2 / s`) in `src/internal/physical-inertia/preparePhysicalInertiaSpin.ts` without caller-specific rules. Earlier checks passed against exact rational spin `(1152, -669, 2368)/169`, rest-frame `(4, -9, 20)`, unrelated shapes across `1e-2..1e2`, mutation isolation, and nonfinite centre propagation in `src/physics/dynamics/AutoMovieGeometryPhysicalInertiaTensor.test.ts` (123 earlier Space cases passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `preparePhysicalInertiaSpin.ts`; skips assembling a full 3x3 tensor matrix array for the caller and computes `L` directly from prepared principal moments, supplied rotation, and angular velocity while retaining centre subtraction so nonfinite centres propagate identically with `prepareCompute`.
- Shape construction: Reviewed and inapplicable; angular momentum calculation.
- Spatial queries: Reviewed and inapplicable; constant-time rigid-body product.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and applied; matches independent exact rational spin and `T_own * omega` across scales `1e-2..1e2` to `<= 1e-12` and propagates `NaN` centres even at zero velocity (`AutoMovieGeometryPhysicalInertiaTensor.test.ts`).
- Approximation: Reviewed and inapplicable; exact rigid-body angular momentum in binary64.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls; snapshots part principal moments once at preparation and reuses them across repeated `(rotation, velocity)` queries while returning detached vectors (`AutoMovieGeometryPhysicalInertiaTensor.test.ts:199-216`). Direct constant-time evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit of `preparePhysicalInertiaSpin.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true
