# src/motion/interpolation/AutoMovieGeometryMotionSampling.ts#AutoMovieGeometryMotionSampling.IMinimumJerk.profile

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IMinimumJerk.profile` declares the normalized rest-to-rest displacement, rate and acceleration profile; the implementation is `src/internal/keyframes/motion-sampling/prepareMinimumJerk.ts#prepareMinimumJerk`, consumed by keyframe sampling. It evaluates the polynomial law at any normalized time and computes no geometric shape or mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only displacement, first and second derivatives at the supplied normalized time are returned.
- Shape construction: No shape is constructed; the five-degree minimum-jerk polynomial is evaluated directly.
- Spatial queries: No spatial query is performed.
- Coupling: All three derivatives are computed from the same normalized coordinate and held together in one profile.
- Numerical decisions: Endpoints are held at exact rest values; evaluation is closed-form binary64 arithmetic with no iteration.
- Approximation: The polynomial is the stated minimum-jerk law; no fitting error is introduced beyond binary64 rounding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The profile closure is prepared once and contains no per-call allocation or mutable cache; repeated evaluations are independent.

- satisfied: true

# src/motion/interpolation/AutoMovieGeometryMotionSampling.ts#AutoMovieGeometryMotionSampling.IMinimumJerk.share

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IMinimumJerk.share` declares the displacement-only part of the normalized rest-to-rest interpolation, implemented by `src/internal/keyframes/motion-sampling/prepareMinimumJerk.ts#prepareMinimumJerk`. It returns a scalar share for any normalized time and computes no volume, mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the scalar displacement share is produced.
- Shape construction: No shape is constructed; the share is read from the same polynomial profile.
- Spatial queries: No spatial query is performed.
- Coupling: Share and profile are derived from the same minimum-jerk coefficients so consumers using either agree.
- Numerical decisions: Endpoints are held exactly at rest; evaluation is closed-form with no tolerance.
- Approximation: No additional approximation beyond binary64 evaluation of the stated polynomial.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared closure is reusable across calls without rebuilding and holds no hidden global cache.

- satisfied: true

# src/motion/interpolation/AutoMovieGeometryMotionSampling.ts#AutoMovieGeometryMotionSampling.IMinimumJerk.rate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IMinimumJerk.rate` declares the first-derivative part of the normalized movement, implemented by `src/internal/keyframes/motion-sampling/prepareMinimumJerk.ts#prepareMinimumJerk`. It returns zero outside the movement and the derivative inside, computing no mass or geometric property.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the scalar rate at the supplied normalized time is returned.
- Shape construction: No shape is constructed; the rate is the derivative of the minimum-jerk profile.
- Spatial queries: No spatial query is performed.
- Coupling: The rate shares the profile coefficients with `share` and `profile`, keeping derivatives consistent.
- Numerical decisions: Outside the movement interval the rate is exactly zero; inside it is closed-form binary64 arithmetic.
- Approximation: No approximation beyond binary64 evaluation of the stated polynomial.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The closure reuses the prepared coefficients on every read and creates no retained per-call structure or hidden cache.

- satisfied: true
