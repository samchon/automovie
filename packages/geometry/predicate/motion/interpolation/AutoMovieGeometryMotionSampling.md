# src/motion/interpolation/AutoMovieGeometryMotionSampling.ts#AutoMovieGeometryMotionSampling.IMinimumJerk.profile

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`profile` gives the share, speed and acceleration of a movement from rest to rest at a normalized time. `src/internal/keyframes/motion-sampling/prepareMinimumJerk.ts` supplies it by the quintic of Flash and Hogan (1985). A normalized time goes in, and three numbers of the unit interval come out. The function knows neither what moves nor for how long: a caller multiplies by its own distance, turn or opening and divides by its own duration, so a hand that reaches and a door that swings read one curve. This is binary64 arithmetic, which belongs to Geometry. Which movement follows the curve, and when, stays with Kinematics.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The three values come from three short products in one record. A caller of one value has `share` or `rate` instead.
- Shape construction: Reviewed and inapplicable. The curve depends on one number.
- Spatial queries: Reviewed and inapplicable. Nothing is searched.
- Coupling: Reviewed and applied. Each value has its closed form in the normalized time.
- Numerical decisions: Reviewed and applied. The ends return their exact values. Above one half the share is read from the other end, which keeps it from passing 1.
- Approximation: Reviewed and inapplicable. The quintic is the law and not a fit of it.

`src/internal/keyframes/motion-sampling/prepareMinimumJerk.test.ts#matches Flash and Hogan's quintic and its derivatives at closed-form points` compares the production function with fractions worked out by hand. `src/motion/interpolation/AutoMovieGeometryMotionSampling.test.ts#defines 30 fps FRAME_STEP and enforces IMinimumJerk profile, share, and rate laws across boundaries` holds both derivatives to differences of the same curve and the record to its scalar readers. Both passed locally.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader holds no state, and each call returns a new record. There is nothing to prepare, retain or invalidate, and a direct evaluation costs less than reading a table of the curve.

- satisfied: true

# src/motion/interpolation/AutoMovieGeometryMotionSampling.ts#AutoMovieGeometryMotionSampling.IMinimumJerk.share

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`share` gives the completed part of a movement and holds 0 before it and 1 after it. `src/internal/surface-frame/engineViewJointedPath/create.ts` turns the frame of a jointed path at each joint with it. It is `src/internal/unit-step/smootherstepClamped.ts`, and nothing in it tells a joint of a limb from a bend of a pipe.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. No speed, acceleration or record is made.
- Shape construction: Reviewed and inapplicable. One number goes in and one comes out.
- Spatial queries: Reviewed and inapplicable. Nothing is searched.
- Coupling: Reviewed and applied. The quintic is evaluated directly.
- Numerical decisions: Reviewed and applied. The upper half is 1 less the share of the remaining time. Expanding the quintic there instead can pass 1 by a rounding just before the end.
- Approximation: Reviewed and inapplicable. No table or fit replaces the quintic.

`src/internal/keyframes/motion-sampling/prepareMinimumJerk.test.ts#stays inside [0, 1] just before the end` passed locally at the last representable time below 1.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Every call is direct and allocates nothing. `create.ts` obtains the curve once when its module loads and keeps no value of it, so no edit of a path can meet a stale share.

- satisfied: true

# src/motion/interpolation/AutoMovieGeometryMotionSampling.ts#AutoMovieGeometryMotionSampling.IMinimumJerk.rate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`rate` gives the slope of the share in normalized time and 0 outside the movement. The caller divides it by its own duration, or by a length where the curve runs along a path. `src/internal/surface-frame/engineViewJointedPath/create.ts` does the second for the plane of a section that turns at a joint. It takes the slope from the same `src/internal/unit-step/smootherstepRate.ts` that stands behind `rate`, at places inside the turn, where the limits of `rate` do not matter. The curve knows neither the turn nor its length, so a pipe and an arm have the same slope.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The slope alone is computed.
- Shape construction: Reviewed and inapplicable. No shape takes part.
- Spatial queries: Reviewed and inapplicable. Nothing is searched.
- Coupling: Reviewed and applied. The slope is the closed form 30 u² (1 − u)².
- Numerical decisions: Reviewed and corrected. The former code expanded (1 − u)² to 1 − 2u + u², which cancels near the end and has no correct digit once the true factor falls to the rounding of 1. The slope now comes from `src/internal/unit-step/smootherstepRate.ts`, whose factors are exact differences there.
- Approximation: Reviewed and inapplicable. The slope is the derivative itself and not a difference quotient.

`src/internal/keyframes/motion-sampling/prepareMinimumJerk.test.ts#matches Flash and Hogan's quintic and its derivatives at closed-form points` holds two slopes to exact fractions. `#keeps the digits of the slope just before the end` reads the last time below 1, where the expanded factor has none left. Both passed locally.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function keeps nothing, and a call costs five products and two differences. Preparing it would add storage and save nothing.

- satisfied: true
