# src/math/algebra/AutoMovieGeometryTolerance.ts#AutoMovieGeometryTolerance.rotationErrorDegrees

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns shortest orientation-difference measurement between two quaternions in degrees in `src/math/algebra/AutoMovieGeometryTolerance.ts` so every visual-approximation check uses one `q`/`-q`-invariant metric without caller-specific rules. Earlier checks passed on axis, diagonal, 4-component non-axis, antipodal, scaled, 90/180-degree, and degenerate inputs in `src/math/algebra/AutoMovieGeometryTolerance.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `AutoMovieGeometryTolerance.ts:30-70`; computes only the scalar angle via `rotationErrorRadians(actual, expected) * RAD2DEG` with zero object allocations.
- Shape construction: Reviewed and inapplicable; scalar angular metric.
- Spatial queries: Reviewed and inapplicable; constant-time quaternion error.
- Coupling: Reviewed and applied via closed-form relative quaternion `actual * conj(expected)` and `2 * atan2(|vec|, |w|)`.
- Numerical decisions: Reviewed and applied; max-component pre-scaling prevents intermediate overflow and underflow, antisymmetric pairing `(ax * ew - aw * ex) + (az * ey - ay * ez)` yields exact `0` for equal, antipodal, and scaled 4-component quaternions without `1 - cos` cancellation, and zero or non-finite inputs return `NaN`, previously verified in `AutoMovieGeometryTolerance.test.ts`.
- Approximation: Reviewed and inapplicable; exact shortest geodesic angle on SO(3) in binary64.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free constant-time evaluator that shares `rotationErrorRadians` with `withinRotation` (`AutoMovieGeometryTolerance.test.ts`). Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit of `AutoMovieGeometryTolerance.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryTolerance.ts#AutoMovieGeometryTolerance.withinRotation

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns enforcing the canonical `<= 0.5 deg` (or stricter) shortest rotation tolerance in `src/math/algebra/AutoMovieGeometryTolerance.ts` without caller-specific rules. Earlier checks passed on inclusive `+-0.5 deg`, `+-0.500001 deg`, 360-degree wrap, `q`/`-q` pairs, tightened overrides, rejected relaxations, and zero/NaN refusals in `src/math/algebra/AutoMovieGeometryTolerance.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `AutoMovieGeometryTolerance.ts:91-99`; rejects invalid or relaxed `maxDegrees > 0.5` before computing any quaternion arithmetic and compares in radians directly.
- Shape construction: Reviewed and inapplicable; boolean tolerance predicate.
- Spatial queries: Reviewed and inapplicable; constant-time predicate.
- Coupling: Reviewed and applied by delegating directly to `rotationErrorRadians`.
- Numerical decisions: Reviewed and applied; inherits exact `0` antipodal cancellation and max-component scaling from `rotationErrorRadians`, rejects `NaN`, negative, or relaxed limits via `!(maxDegrees >= 0 && maxDegrees <= POLICY.maxRotationDegrees)`, and satisfies inclusive `<= 0.5 deg` across all axes in `AutoMovieGeometryTolerance.test.ts`.
- Approximation: Reviewed and inapplicable; exact comparison against the canonical policy threshold.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free predicate reusing `rotationErrorRadians` without duplicating quaternion math (`AutoMovieGeometryTolerance.test.ts`). Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryTolerance.ts#AutoMovieGeometryTolerance.positionError

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns local-space Euclidean displacement measurement between two 3D points in `src/math/algebra/AutoMovieGeometryTolerance.ts` without caller-specific rules. Earlier checks passed with translation-invariance controls across world offsets `2^20..2^22` in `src/math/algebra/AutoMovieGeometryTolerance.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `AutoMovieGeometryTolerance.ts:102-111`; computes only the scalar Euclidean norm with zero allocations.
- Shape construction: Reviewed and inapplicable; scalar distance metric.
- Spatial queries: Reviewed and inapplicable; constant-time point difference.
- Coupling: Reviewed and applied via `hypotBinary64(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z)`.
- Numerical decisions: Reviewed and applied; `hypotBinary64` scales differences to avoid intermediate squaring overflow and underflow while exact differences preserve translation invariance, previously verified in `AutoMovieGeometryTolerance.test.ts`.
- Approximation: Reviewed and inapplicable; exact Euclidean distance in binary64.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free evaluator shared by `withinPosition` (`AutoMovieGeometryTolerance.test.ts`). Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryTolerance.ts#AutoMovieGeometryTolerance.positionTolerance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns computing the inclusive absolute positional bound (`<= 0.5%` of `referenceExtent`, or positive `characteristicExtent` only when `referenceExtent === 0`) in `src/math/algebra/AutoMovieGeometryTolerance.ts` without caller-specific rules. Earlier checks passed on dyadic `0.5% * 25 = 0.125`, zero-reference fallback, invalid-reference refusals (`NaN`, `-1`, `Infinity`), and relaxed-override refusals in `src/math/algebra/AutoMovieGeometryTolerance.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `AutoMovieGeometryTolerance.ts:120-132`; returns `NaN` immediately on invalid bounds or extents and computes one product `maxRelative * scale` with zero allocations.
- Shape construction: Reviewed and inapplicable; scalar tolerance bound.
- Spatial queries: Reviewed and inapplicable; constant-time calculation.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and applied; refuses negative, `NaN`, or infinite `referenceExtent` without falling back to `characteristicExtent`, refuses relaxed `maxRelative > 0.005`, and verifies exact dyadic boundaries in `AutoMovieGeometryTolerance.test.ts`.
- Approximation: Reviewed and inapplicable; exact scalar product.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free helper shared by `withinPosition` (`AutoMovieGeometryTolerance.test.ts`). Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryTolerance.ts#AutoMovieGeometryTolerance.withinPosition

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns enforcing the canonical `<= 0.5%` local-space positional tolerance in `src/math/algebra/AutoMovieGeometryTolerance.ts` without caller-specific rules. Earlier checks passed at, below, and above the exact `0.125` dyadic boundary, under large world shifts, with zero-extent fallback, and under refusal controls in `src/math/algebra/AutoMovieGeometryTolerance.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `AutoMovieGeometryTolerance.ts:140-154`; evaluates `positionTolerance` first and short-circuits to `false` without computing `positionError` when the tolerance is invalid.
- Shape construction: Reviewed and inapplicable; boolean tolerance predicate.
- Spatial queries: Reviewed and inapplicable; constant-time predicate.
- Coupling: Reviewed and applied by composing `positionTolerance` and `positionError`.
- Numerical decisions: Reviewed and applied; inclusive `<=` comparison with `!(limit >= 0)` rejecting `NaN` limits and `hypotBinary64` preventing distance overflow/underflow, previously verified in `AutoMovieGeometryTolerance.test.ts`.
- Approximation: Reviewed and inapplicable; exact comparison against the canonical policy bound.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free predicate reusing `positionTolerance` and `positionError` (`AutoMovieGeometryTolerance.test.ts`). Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryTolerance.ts#AutoMovieGeometryTolerance.sizeTolerance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns computing the inclusive absolute size bound (`<= 0.5%` of `|referenceSize|`, or positive `characteristicExtent` only when `referenceSize === 0`) in `src/math/algebra/AutoMovieGeometryTolerance.ts` without caller-specific rules. Earlier checks passed on dyadic boundaries, zero-size fallback, invalid-reference refusals, and relaxed-override refusals in `src/math/algebra/AutoMovieGeometryTolerance.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `AutoMovieGeometryTolerance.ts:163-175`; returns `NaN` immediately on invalid bounds or sizes and computes one product `maxRelative * scale` with zero allocations.
- Shape construction: Reviewed and inapplicable; scalar tolerance bound.
- Spatial queries: Reviewed and inapplicable; constant-time calculation.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and applied; takes `Math.abs(referenceSize)` so signed reference sizes work identically while refusing `NaN`, infinite, or relaxed limits without falling back to `characteristicExtent`, previously verified in `AutoMovieGeometryTolerance.test.ts`.
- Approximation: Reviewed and inapplicable; exact scalar product.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free helper shared by `withinSize` (`AutoMovieGeometryTolerance.test.ts`). Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryTolerance.ts#AutoMovieGeometryTolerance.withinSize

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns enforcing the canonical `<= 0.5%` scalar size tolerance in `src/math/algebra/AutoMovieGeometryTolerance.ts` without caller-specific rules. Earlier checks passed at, below, and above `25.125`, with zero-size fallback, invalid references, and override tightening/refusal in `src/math/algebra/AutoMovieGeometryTolerance.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `AutoMovieGeometryTolerance.ts:181-191`; evaluates `sizeTolerance` first and short-circuits to `false` when the limit is invalid.
- Shape construction: Reviewed and inapplicable; boolean tolerance predicate.
- Spatial queries: Reviewed and inapplicable; constant-time predicate.
- Coupling: Reviewed and applied by composing `sizeTolerance` and `Math.abs(actualSize - expectedSize)`.
- Numerical decisions: Reviewed and applied; rejects `NaN` limits and `NaN` sizes via `<=` comparison and verifies exact dyadic boundaries in `AutoMovieGeometryTolerance.test.ts`.
- Approximation: Reviewed and inapplicable; exact comparison against the canonical policy bound.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free predicate reusing `sizeTolerance` (`AutoMovieGeometryTolerance.test.ts`). Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true
