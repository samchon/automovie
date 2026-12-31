# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.identity

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns unit-quaternion identity construction in `src/internal/rotation/quaternion/identity.ts` for Kinematics, Physics, Render, and Geometry consumers. `AutoMovieGeometryQuaternion.test.ts` verifies values and fresh-object ownership. Earlier checks passed in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; allocates only `{ x: 0, y: 0, z: 0, w: 1 }`.
- Shape construction: Reviewed and inapplicable; scalar record creation.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form with zero arithmetic.
- Numerical decisions: Reviewed; exact binary64 constants 0 and 1.
- Approximation: Reviewed and inapplicable; exact constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no shared mutable singleton; returns a fresh record so downstream writes never alias identity. Direct creation needs no preparation. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.create

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns unchecked quaternion record construction in `src/internal/rotation/quaternion/create.ts` for internal and external rotation builders across all packages. `AutoMovieGeometryQuaternion.test.ts` verifies exact component storage without normalization. Earlier checks passed in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; stores the four supplied numbers directly without normalizing.
- Shape construction: Reviewed and inapplicable; record constructor.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied with zero arithmetic.
- Numerical decisions: Reviewed; preserves all four binary64 values bitwise.
- Approximation: Reviewed and inapplicable; exact storage.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls; allocates a fresh record per call with no hidden cache. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.copy

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns defensive quaternion copying in `src/internal/rotation/quaternion/copy.ts`. The input is any quaternion, and the result is a new record with the same four numbers. Whoever keeps it is safe from later edits of the source. The numbers are not normalized or checked, so nothing about their use is assumed. The public cases have not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; copies only `x`, `y`, `z`, `w`, stripping extra properties.
- Shape construction: Reviewed and inapplicable; record copy only.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied with zero arithmetic.
- Numerical decisions: Reviewed; exact bitwise copy of all four numbers.
- Approximation: Reviewed and inapplicable; exact copy.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; allocates one fresh record. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.dot

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the 4-component quaternion dot product in `src/internal/rotation/quaternion/dot.ts` for hemisphere alignment, angle checks, and interpolation across packages. `AutoMovieGeometryQuaternion.test.ts` checks identity and 60-degree turn cosines. Earlier checks passed in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; computes only the single scalar inner product with zero allocation.
- Shape construction: Reviewed and inapplicable; scalar algebra.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form (4 muls, 3 adds).
- Numerical decisions: Reviewed; standard binary64 4-term inner product per contract, previously verified on identity, orthogonal half-turn, and 60-degree cosines in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts` (earlier result, 42/42 matched).
- Approximation: Reviewed and inapplicable; exact algebraic formula in binary64.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free, direct 7-flop calculation; no prepared structure is warranted. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.multiply

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the Hamilton product of two quaternions in `src/internal/rotation/quaternion/multiply.ts` for joint chains, rigid frames, and skinning across all packages. `AutoMovieGeometryQuaternion.test.ts` tests basis units `i, j, k`, identity, associativity, and unit preservation across 256 seeded triples. Earlier checks passed in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; computes only the four product components.
- Shape construction: Reviewed and inapplicable; quaternion algebra.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form (16 muls, 12 adds/subs).
- Numerical decisions: Reviewed; standard binary64 arithmetic matching glTF `(x, y, z, w)` convention, without renormalizing (callers renormalize long chains as needed).
- Approximation: Reviewed and inapplicable; exact Hamilton product in binary64.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests with no caches; leaves inputs unmodified and returns a fresh quaternion record. Direct evaluation needs no preparation. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.normalize

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns overflow- and underflow-safe quaternion normalization in `src/internal/rotation/quaternion/normalize.ts` (`readNormalizedQuaternion`) for all rotation consumers across packages. `AutoMovieGeometryQuaternion.test.ts` tests normal inputs, zero-to-identity fallback, and extreme finite scales (`Number.MIN_VALUE`, `2^-600`, `2^600`).

Earlier checks passed in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts` (earlier Geometry suite, 6338/6338 passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; computes only the normalized four-component unit quaternion.
- Shape construction: Reviewed and inapplicable; vector normalization.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form via scaled norm division (`readNormalizedQuaternion`), avoiding iterative root finding.
- Numerical decisions: Reviewed; handles subnormal (`Number.MIN_VALUE`) and huge (`2^600`) finite magnitudes by scaling before squaring so finite nonzero quaternions do not underflow to zero or overflow to `Infinity`, returning identity on exact zero.
- Approximation: Reviewed and inapplicable; exact normalization formula.

Earlier checks passed on unit, zero-to-identity, `Number.MIN_VALUE`, `2^-600`, and `2^600` inputs in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts` (earlier Geometry suite, 6338/6338 passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; returns a fresh quaternion record. Direct evaluation needs no preparation; note that `AutoMovieGeometryRigidTransform.inverse` redundantly calls `normalize(inverse(q))` even though `AutoMovieGeometryQuaternion.inverse` already normalizes. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.inverse

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns unit-normalized quaternion inversion (conjugate divided by norm) in `src/internal/rotation/quaternion/inverse.ts` for rigid frames, frame unconjugation, and kinematic chains across packages. `AutoMovieGeometryQuaternion.test.ts` tests general inputs, zero-to-identity fallback, and extreme scales (`Number.MIN_VALUE`, `2^-600`, `2^600`). Earlier checks passed in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; computes conjugate normalization directly in one pass without creating an unnormalized intermediate conjugate.
- Shape construction: Reviewed and inapplicable; quaternion inversion.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form via scaled norm division and sign negation on `x, y, z`.
- Numerical decisions: Reviewed; shares `normalize`'s extreme-magnitude scaling so `Number.MIN_VALUE` and `2^600` invert accurately to unit length, and zero yields identity.
- Approximation: Reviewed and inapplicable; exact unit inverse.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; returns a fresh quaternion. Downstream caller `AutoMovieGeometryRigidTransform.inverse` wraps this result in a redundant second `normalize(...)` call. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.prepareAxisAngle

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns axis-snapshotted degree-to-quaternion preparation in `src/internal/rotation/quaternion/prepareAxisAngle.ts` for joint hinges, camera sweeps, and model part rotations across all packages. `AutoMovieGeometryQuaternion.test.ts` tests non-unit axis snapshotting, post-prepare mutation isolation, and zero-axis identity fallback across multiple axes. Earlier checks passed in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; normalizes the axis once during preparation and evaluates only `sin`/`cos` of half-angle per sample.
- Shape construction: Reviewed and inapplicable; rotation builder.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form using `sinBinary64` and `cosBinary64` on `angleDeg * (DEG2RAD / 2)`.
- Numerical decisions: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts` (earlier result, 42/42 matched); `quaternionNormalizationDivisor` scales extreme finite axes (`Number.MIN_VALUE`, `1e308`) before length normalization, handles zero axis as identity, and isolates post-prepare mutations.
- Approximation: Reviewed and inapplicable; exact Rodrigues half-angle quaternion formula.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests with zero global, `WeakMap`, input-attached, or argument-passed caches; firsthand audit of `src/internal/rotation/quaternion/prepareAxisAngle.ts` and getter counting in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts` (earlier result, 42/42 matched) confirm 1 axis normalization (3 coordinate reads) during preparation and 0 axis reads across 16 subsequent angle probes without rebuilding.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.rotateVector

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns active right-handed vector rotation by a unit quaternion in `src/internal/rotation/quaternion/rotateVector.ts`, shared across Geometry, Kinematics, Physics, and Render. `AutoMovieGeometryQuaternion.test.ts` checks standard turns, extreme finite components (`1e308`, `Number.MIN_VALUE`, `Number.MAX_VALUE`), `Infinity` and `NaN` propagation, and round-trips across axes and scales `1e-3..1e3`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; computes all three rotated coordinates directly via the cross-product form `v + w * t + q_v x t` (`t = 2 * (q_v x v)`), falling back to scaled overflow recovery only when a component overflows while inputs are finite.
- Shape construction: Reviewed and inapplicable; vector rotation.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form (no solve).
- Numerical decisions: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts` (earlier result, 42/42 matched); retains exact direct formula on representable components, recovers overflowing finite intermediates (`{ 1e308, 0, MIN_VALUE }` and `{ MAX_VALUE, 0, 0 }` half-turns), and propagates `NaN` on nonfinite inputs.
- Approximation: Reviewed and inapplicable; exact quaternion rotation formula.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no hidden cache; leaves `q` and `v` unchanged and returns a fresh `IAutoMovieVector3`. Allocation-sensitive hot loops can call `rotateVectorInto` instead. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.rotateVectorInto

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns zero-allocation in-place vector rotation into a caller-owned `IAutoMovieVector3` in `src/internal/rotation/quaternion/rotateVectorInto.ts` (`readRotatedVector`), supporting tight kinematics and physics loops with optional `out === v` aliasing. `AutoMovieGeometryQuaternion.test.ts` checks `Object.is`-equivalent results against `rotateVector` for both separate and aliased outputs.

Earlier checks passed in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts` (earlier Geometry suite, 6338/6338 passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; shares `readRotatedVector` with `rotateVector` so the direct path allocates zero objects and writes only `out.x`, `out.y`, `out.z`.
- Shape construction: Reviewed and inapplicable; vector rotation.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form without solving.
- Numerical decisions: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts` (earlier result, 42/42 matched); reads all inputs before writing `out`, handles `out === v` aliasing safely, and matches `rotateVector` across extreme `{ 1e308, 0, MIN_VALUE }` and multi-scale inputs.
- Approximation: Reviewed and inapplicable; exact quaternion rotation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches; writes directly into caller-owned `out` without building any spatial, loft, winding, or skin index, verified for separate, aliased, and extreme-scale inputs in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts` (earlier result, 42/42 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.rotateVectorY

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns reading solely the rotated Y coordinate of a vector in `src/internal/rotation/quaternion/rotateVectorY.ts` for ground-clearance, floor-height, and vertical-projection callers that do not need X or Z. `AutoMovieGeometryQuaternion.test.ts` verifies agreement with `rotateVector(q, v).y` including overflow cases across axes and scales.

Earlier checks passed in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts` (earlier Geometry suite, 6338/6338 passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; skips computing the rotated X and Z output components and avoids allocating a vector object when only Y is requested.
- Shape construction: Reviewed and inapplicable; single scalar coordinate rotation.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form for the second row of the quaternion rotation.
- Numerical decisions: Reviewed; shares overflow-recovery parity with `rotateVector` on finite inputs and propagates `Infinity`/`NaN` consistently.
- Approximation: Reviewed and inapplicable; exact Y component of quaternion rotation.

Earlier checks passed against `rotateVector(q, v).y` across four axes (`x`, `y`, `z`, `(2, -3, 6)`) and three scales (`1e-3`, `1`, `1e3`) in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts:187` (earlier Geometry suite, 6338/6338 passed), using a constant-time 9-multiply scalar formula with zero object allocation and overflow fallback (`readRotatedVector`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, zero-allocation scalar evaluation with no hidden caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.prepareSlerp

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns prepared shorter-arc spherical linear interpolation in `src/internal/rotation/quaternion/prepareSlerp.ts`, serving keyframe animation, camera transitions, and pose blending across packages. `AutoMovieGeometryQuaternion.test.ts` tests hemisphere flipping, post-prepare mutation isolation, extrapolation, near-parallel nlerp fallback, and 256 seeded unit-length checks. Earlier checks passed in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; precomputes hemisphere sign, `shortestCosine`, and either chord delta (nlerp branch) or `theta` and `sin(theta)` (slerp branch) once during preparation, avoiding per-sample `dot`, `acos`, and `sin(theta)`.
- Shape construction: Reviewed and inapplicable; rotation interpolation.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed; handles antipodal hemisphere alignment (`cosine < 0`), renormalizes both nlerp and slerp outputs via `readNormalizedQuaternionScalars` to suppress `acos` norm drift near `QUATERNION_NLERP_DOT_THRESHOLD`, and avoids `0 / 0` when `shortestCosine > QUATERNION_NLERP_DOT_THRESHOLD`; note that `first` allocates a wrapper object `{ x, y, z, w }` in closure scope whereas `b` is captured as four plain scalars.
- Approximation: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts` (earlier result, 42/42 matched); replaces constant-speed spherical arc with normalized linear chord above `QUATERNION_NLERP_DOT_THRESHOLD` (previously verified against exact chord formula at 1 degree and 256 seeded unit rotations; callers requiring exact constant angular speed use `prepareArc`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches; firsthand audit of `src/internal/rotation/quaternion/prepareSlerp.ts` and getter counting in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts` (earlier result, 42/42 matched) confirm 1 endpoint snapshot (4 coordinate reads on `b`) during preparation and 0 endpoint reads across 16 subsequent ratio probes without rebuilding, with full mutation isolation.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.prepareArc

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns constant-angular-speed shorter-arc interpolation in `src/internal/rotation/quaternion/prepareArc.ts` for callers that cannot substitute nlerp at small angles. Earlier checks passed in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts` and `src/internal/rotation/quaternion/prepareArc.test.ts` (earlier result, 42/42 matched) across ordinary 90-degree, hemisphere-flipped, `1e-8` tiny, identical, subnormal, slightly non-unit, and extrapolated ratios.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `src/internal/rotation/quaternion/prepareArc.ts`; precomputes hemisphere-aligned endpoints, chord-based `angle = 2 * asin(min(1, hypot(da) / 2))`, and `sin(angle)` once at preparation time, returning a constant snapshot reader when `angle === 0` or `denominator === 0`.
- Shape construction: Reviewed and inapplicable; rotation interpolation.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form without iterative solving.
- Numerical decisions: Reviewed and previously verified in `src/internal/rotation/quaternion/prepareArc.ts` and `src/math/algebra/AutoMovieGeometryQuaternion.test.ts` (earlier result, 42/42 matched); clamping `halfChord` to `1` prevents `asin` `NaN` on slightly non-unit inputs, guarding `denominator === 0` prevents `0 / 0` `NaN` on subnormal separations, and `1e-8` tiny-arc midpoint divides the angle in half within `1e-15`.
- Approximation: Reviewed and inapplicable; evaluates the exact constant-speed arc formula without nlerp substitution.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests with zero global, `WeakMap`, input-attached, or argument-passed caches; firsthand audit of `src/internal/rotation/quaternion/prepareArc.ts` and getter counting in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts` (earlier result, 42/42 matched) confirm 1 endpoint snapshot (4 coordinate reads on `b`) during preparation and 0 endpoint reads across 16 subsequent ratio probes without rebuilding, with full post-prepare mutation isolation.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.angle

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns shortest geodesic angular separation in radians between two unit rotations in `src/internal/rotation/quaternion/angle.ts` (`readQuaternionAngle`), used by Kinematics, Recovery, and tolerance checks across packages. `AutoMovieGeometryQuaternion.test.ts` checks symmetry, quarter/half turns, and identity across four axes. Earlier checks passed in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; computes only the single scalar angle without allocating objects.
- Shape construction: Reviewed and inapplicable; scalar angular metric.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form via `readQuaternionAngle`.
- Numerical decisions: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts` (earlier result, 42/42 matched); invariant under negation of either quaternion and accurate at `1e-8` micro-radian, quarter-turn, and antipodal `pi` boundaries.
- Approximation: Reviewed and inapplicable; exact geodesic angle formula.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, zero-allocation direct computation with no hidden caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.angleAfterNormalize

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns measuring shortest rotation angle after normalizing the first quaternion in `src/internal/rotation/quaternion/angleAfterNormalize.ts`, preserving the exact two-step rounding and zero/nonfinite semantics required by callers that hold unnormalized first operands. `AutoMovieGeometryQuaternion.test.ts` checks scaled inputs across axes. Earlier checks passed in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; normalizes only the first quaternion as contracted and computes the scalar angle without allocating unnecessary output vectors.
- Shape construction: Reviewed and inapplicable; scalar metric.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied as direct composition of `normalize` and `angle`.
- Numerical decisions: Reviewed; retains separate normalization rounding and zero-to-identity behavior by documented contract, though zero/nonfinite first-operand edge cases are not directly tested in `AutoMovieGeometryQuaternion.test.ts`.
- Approximation: Reviewed and inapplicable; exact angle of the normalized pair.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests with no caches; direct evaluation requires no preparation. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.conjugateAxisAngle

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns Lie-algebra frame conjugation (`Ad_B(r) = B * r`) in `src/internal/rotation/conjugateAxisAngle.ts` without trigonometric conversion.

The inputs are the orientation of a frame and a rotation vector stated in that frame. The result is the same rotation, stated in the parent frame. Changing the frame of a rotation is algebra on two values, and it poses no joint. The function forwards to `rotateVector`, so the package holds this calculation once. Any orientation and any length of the vector are admitted.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; delegates directly to `rotateVector(basis, axisAngle)` without building a 3x3 rotation matrix or calling `sin`/`cos`.
- Shape construction: Reviewed and inapplicable; vector rotation.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form via one quaternion-vector rotation.
- Numerical decisions: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts` (earlier result, 42/42 matched); inherits `rotateVector`'s direct arithmetic and exact overflow recovery on `{ 1e308, 0, MIN_VALUE }` and multi-scale round-trips.
- Approximation: Reviewed and inapplicable; exact adjoint action on `so(3)`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless thin delegation to `rotateVector` with zero global, `WeakMap`, input-attached, or argument-passed caches; direct evaluation builds no spatial, loft, winding, or skin index, previously verified across scales and extreme finite inputs in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts` (earlier result, 42/42 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.unconjugateAxisAngle

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns inverse Lie-algebra frame conjugation (`Ad_{B^T}(r) = B^T * r`) in `src/internal/rotation/unconjugateAxisAngle.ts` without trigonometric conversion.

The inputs are the orientation of a frame and a rotation vector stated in the parent frame. The result is the same rotation, stated in the frame itself, so the function undoes `conjugateAxisAngle`. It takes the shared `inverse` and `rotateVector` and holds no formula of its own. Any orientation and any length of the vector are admitted.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed; calls `rotateVector(inverse(basis), axisAngle)`, which allocates an intermediate normalized inverse quaternion object per call even when `basis` is already unit (negating `x, y, z` inline in `rotateVector` would avoid both the allocation and the norm pass when unit, though normalizing defensively handles non-unit `basis`).
- Shape construction: Reviewed and inapplicable; vector rotation.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form via `inverse` and `rotateVector`.
- Numerical decisions: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts` (earlier result, 42/42 matched); inherits `inverse`'s extreme-magnitude scaling and `rotateVector`'s overflow recovery on `{ 1e308, 0, MIN_VALUE }` and multi-scale round-trips.
- Approximation: Reviewed and inapplicable; exact inverse adjoint action on `so(3)`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless delegation to `inverse` and `rotateVector` with no hidden caches; callers applying the same `basis` to many vectors cannot reuse the inverted basis without calling `inverse` themselves. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.fromAxisAngleVector

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the exponential map from an `so(3)` axis-angle vector in radians to a unit quaternion in `src/internal/rotation/fromAxisAngleVector.ts` (`turnOfVector`), used by Human rigs, Recovery fitters, and Kinematics across arbitrary axes and magnitudes. `AutoMovieGeometryQuaternion.test.ts` tests zero vector and 60-degree turns across four axes. Earlier checks passed in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `src/internal/rotation/fromAxisAngleVector.ts`; reuses module-level `TURN: Float64Array(4)` scratch only after reading `{ x, y, z }` and copies directly into `{ x, y, z, w }` with zero per-call typed-array allocation.
- Shape construction: Reviewed and inapplicable; scalar-to-quaternion exponential map.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form via `turnOfVector`.
- Numerical decisions: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts` (earlier result, 42/42 matched); resolves `1e-200`, exact small-angle switch boundary `2 * sqrt(1e-5) * (1 +- EPS)`, `-pi`, and `{ MAX_VALUE, -MAX_VALUE, MAX_VALUE }` to unit precision within `4 * EPS`.
- Approximation: Reviewed and inapplicable; evaluates exact `sin`/`cos` half-angle quaternion formula across all nonzero inputs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no hidden caches; delegates core math to `turnOfVector` without duplicating formulas, at the cost of one temporary `Float64Array(4)` per call. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.averageRotationsChordal

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns weighted chordal L2 rotation averaging on `SO(3)` via SVD projection (`nearestRotation`) in `src/internal/rotation/averageRotationsChordal.ts`, serving Recovery pose initialization, multi-view alignment, and Kinematics averaging across arbitrary rotation sets and nonnegative weights. `AutoMovieGeometryQuaternion.test.ts` tests empty input, opposite 180-degree ambiguity (`null`), and 90-degree midpoint averages across four axes. Earlier checks passed in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; skips zero-weight inputs, rejects empty, mismatched, negative-weight, or zero-total-weight inputs before allocating buffers, and runs the exact Shewchuk expansion pass only when cancellation reduces `max |M_ij| <= 256 * Number.EPSILON * totalWeight`.
- Shape construction: Reviewed and inapplicable; 3x3 rotation projection.
- Spatial queries: Reviewed and inapplicable; no spatial structure.
- Coupling: Reviewed and applied by accumulating `M = sum(w_i R_i)` in one linear pass and solving only the single 3x3 SVD projection onto `SO(3)` in `nearestRotation`.
- Numerical decisions: Reviewed and previously verified in `src/internal/rotation/averageRotationsChordal.ts` and `src/math/algebra/AutoMovieGeometryQuaternion.test.ts` (earlier result, 42/42 matched); scales finite nonnegative weights by exact powers of two (`wScaleA * wScaleB`), caches `active` normalized rotations once for the exact Shewchuk expansion fallback (`chordReads === singleNormalizeReads` on Klein-group cancellation with weights `[2^48, 2^48, 2^48, 2^48, 32]`), and rejects empty, negative-weight, or ambiguous opposite pairs with `null`.
- Approximation: Reviewed and inapplicable; computes the exact chordal L2 projection on `SO(3)` to binary64 SVD precision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests with zero global, `WeakMap`, input-attached, or argument-passed caches; allocates `sum`, `comp`, and `M` per call and `exps` only on cancellation fallback while reusing `active` normalized rotations so each active rotation is normalized once even on the exact-expansion fallback, previously verified in `src/math/algebra/AutoMovieGeometryQuaternion.test.ts` (earlier result, 42/42 matched).

- satisfied: true
