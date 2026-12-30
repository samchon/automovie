# src/motion/interpolation/AutoMovieGeometryMotionSampling.ts#AutoMovieGeometryMotionSampling.IMinimumJerk.profile

[Public definition](../../../src/motion/interpolation/AutoMovieGeometryMotionSampling.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IMinimumJerk.profile` is the shared normalized rest-to-rest quintic interpolation contract returning displacement, velocity, and acceleration together at normalized time `u`, consumed by Geometry and Kinematics motion samplers without caller-specific curves. Earlier checks passed in [AutoMovieGeometryMotionSampling.test.ts](../../../src/motion/interpolation/AutoMovieGeometryMotionSampling.test.ts) (`1/1` passed previously).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and verified in [AutoMovieGeometryMotionSampling.test.ts](../../../src/motion/interpolation/AutoMovieGeometryMotionSampling.test.ts); pairs all three quintic polynomial values (`s`, `ds`, `dds`) in one evaluation when callers need displacement, velocity, and acceleration together, while `share` and `rate` let scalar callers avoid unused derivatives and object allocation (`profileCalls === 0` across `n = 16, 32`).
- Shape construction: Reviewed and inapplicable; 1D quintic polynomial interface.
- Spatial queries: Reviewed and inapplicable; scalar evaluation contract.
- Coupling: Reviewed and applied in closed form (`10 u^3 - 15 u^4 + 6 u^5` and its derivatives).
- Numerical decisions: Reviewed and verified in [AutoMovieGeometryMotionSampling.test.ts](../../../src/motion/interpolation/AutoMovieGeometryMotionSampling.test.ts); endpoint clamping outside `[0, 1]` (`u in {-1e6, -1, 0, 1, 2, 1e6}`), midpoint symmetry (`s = 0.5`, `ds = 1.875`, `dds = 0`), and interior central finite-difference parity (`<= 1e-8` for `ds`, `<= 1e-6` for `dds`).
- Approximation: Reviewed and inapplicable; exact minimum-jerk quintic polynomial.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless closed-form interface contract requiring no global, `WeakMap`, input-attached, or argument-passed caches; verified directly in [AutoMovieGeometryMotionSampling.test.ts](../../../src/motion/interpolation/AutoMovieGeometryMotionSampling.test.ts) with deterministic repeated evaluation across `n = 16, 32`.

- satisfied: false

# src/motion/interpolation/AutoMovieGeometryMotionSampling.ts#AutoMovieGeometryMotionSampling.IMinimumJerk.share

[Public definition](../../../src/motion/interpolation/AutoMovieGeometryMotionSampling.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IMinimumJerk.share` is the displacement-only normalized minimum-jerk contract held at endpoints `0` and `1` for callers that need progress without velocity or acceleration. Earlier checks passed in [AutoMovieGeometryMotionSampling.test.ts](../../../src/motion/interpolation/AutoMovieGeometryMotionSampling.test.ts) (`1/1` passed previously).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and verified in [AutoMovieGeometryMotionSampling.test.ts](../../../src/motion/interpolation/AutoMovieGeometryMotionSampling.test.ts); computes scalar displacement without computing velocity or acceleration or invoking `profile` (`profileCalls === 0` across `n = 16, 32`).
- Shape construction: Reviewed and inapplicable; scalar polynomial contract.
- Spatial queries: Reviewed and inapplicable; scalar contract.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and verified in [AutoMovieGeometryMotionSampling.test.ts](../../../src/motion/interpolation/AutoMovieGeometryMotionSampling.test.ts); exact endpoint holds (`0` at `u <= 0`, `1` at `u >= 1`), midpoint `0.5`, and exact parity with `profile(u).s` across interior samples.
- Approximation: Reviewed and inapplicable; exact quintic polynomial.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless allocation-free scalar contract with zero global, `WeakMap`, input-attached, or argument-passed caches; verified directly in [AutoMovieGeometryMotionSampling.test.ts](../../../src/motion/interpolation/AutoMovieGeometryMotionSampling.test.ts).

- satisfied: false

# src/motion/interpolation/AutoMovieGeometryMotionSampling.ts#AutoMovieGeometryMotionSampling.IMinimumJerk.rate

[Public definition](../../../src/motion/interpolation/AutoMovieGeometryMotionSampling.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IMinimumJerk.rate` is the normalized first-derivative minimum-jerk contract (zero outside `[0, 1]`) for speed and tangent callers that do not need displacement or acceleration. Earlier checks passed in [AutoMovieGeometryMotionSampling.test.ts](../../../src/motion/interpolation/AutoMovieGeometryMotionSampling.test.ts) (`1/1` passed previously).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and verified in [AutoMovieGeometryMotionSampling.test.ts](../../../src/motion/interpolation/AutoMovieGeometryMotionSampling.test.ts); computes only the first derivative (`30 u^2 (1 - u)^2`) without computing displacement or acceleration or invoking `profile` (`profileCalls === 0` across `n = 16, 32`).
- Shape construction: Reviewed and inapplicable; scalar derivative contract.
- Spatial queries: Reviewed and inapplicable; scalar contract.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and verified in [AutoMovieGeometryMotionSampling.test.ts](../../../src/motion/interpolation/AutoMovieGeometryMotionSampling.test.ts); exact zero outside `(0, 1)`, peak `1.875` at `u = 0.5`, and central finite-difference parity (`<= 1e-8`) across interior samples.
- Approximation: Reviewed and inapplicable; exact derivative of the minimum-jerk quintic.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless allocation-free scalar contract with zero global, `WeakMap`, input-attached, or argument-passed caches; verified directly in [AutoMovieGeometryMotionSampling.test.ts](../../../src/motion/interpolation/AutoMovieGeometryMotionSampling.test.ts).

- satisfied: false
