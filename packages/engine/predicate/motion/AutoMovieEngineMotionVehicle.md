# src/motion/AutoMovieEngineMotionVehicle.ts#AutoMovieEngineMotionVehicle.ackermann

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states the vehicle frame and sign conventions, the Ackermann condition and its source, how the course point's offset from the rear axle sets the axle's radius, each wheel's angle, why the angles are formed from curvature, what reversing does, the past-90° inner wheel a law refuses against its lock, and the refusal for a radius shorter than the course point's offset.

## @evidence contracts/development/implementation.md#principled-implementation

Every wheel's axis passes through one turn centre on the rear axle's line (Rajamani 2006, §2.2). The rear axle's radius times `|κ|` is `sqrt((1 − rear κ)(1 + rear κ))`, a product of factors that keeps its digits near a straight, and each angle is an `atan2` of curvature-scaled lengths, so a straight returns exact zeros and no `1 / κ` is formed. A course point farther from the rear axle than its radius admits no centre on that axle and is refused rather than clamped.

## @evidence contracts/development/implementation.md#efficient-algorithms

Constant time: one square root and three `atan2` evaluations, with no state.

# src/motion/AutoMovieEngineMotionVehicle.ts#AutoMovieEngineMotionVehicle.rate

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states that the result is a wheel's path length per metre of the course point's, why path lengths follow distances to the shared turn centre, the closed form and its straight-line limit, and that the curve must be one `ackermann` admits.

## @evidence contracts/development/implementation.md#principled-implementation

All body points turn about one centre on the rear axle's line, so their speeds are in the ratio of their distances to it. Both distances are scaled by `|κ|` before the ratio, which gives `hypot(x κ − c, (z + rear) κ)` and reduces to exactly 1 on a straight with no division by curvature.

## @evidence contracts/development/implementation.md#efficient-algorithms

Constant time: one square root and one `hypot`.

# src/motion/AutoMovieEngineMotionVehicle.ts#AutoMovieEngineMotionVehicle.lean

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states the balance it solves, the knife-edge lean, the tyre crown's extra lean with its source, the gravity used and the sign of the result.

## @evidence contracts/development/implementation.md#principled-implementation

The knife-edge lean balances gravity against the centripetal acceleration, `atan(v² κ / g)` with standard gravity; a tyre whose contact rolls out along a crown of radius `t` adds `asin(t sin φ₀ / (h − t))` (Cossalter 2006, ch. 1), the exact geometric correction rather than an empirical factor.

## @evidence contracts/development/implementation.md#efficient-algorithms

Constant time: one `atan` and, with a tyre, one `asin`.

# src/motion/AutoMovieEngineMotionVehicle.ts#AutoMovieEngineMotionVehicle.fork

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states the kinematic steer angle on the ground, how caster and lean project the handlebar angle onto it with its source, the resulting closed form, what caster and lean each ask of the handlebar, and the sign.

## @evidence contracts/development/implementation.md#principled-implementation

The ground steer angle follows the path as in the bicycle model with trail neglected, `tan Δ = L κ`, and the handlebar angle is recovered from Cossalter's projection `tan Δ = tan δ cos ε / cos φ`, so `δ = atan(L κ cos φ / cos ε)` in closed form.

## @evidence contracts/development/implementation.md#efficient-algorithms

Constant time: two cosines and one `atan`.

# src/motion/AutoMovieEngineMotionVehicle.ts#AutoMovieEngineMotionVehicle.tow

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states the drawbar constraint and the hitch angle's differential equation, its Riccati form, the closed-form solution in each of the three cases of `κ d` with the settling, jackknife and wheeling behaviours, the continuous unwrapping through a half turn, and how a law chains legs.

## @evidence contracts/development/implementation.md#principled-implementation

The tractrix `dγ/ds = κ − sin γ / d` becomes a constant-coefficient Riccati equation in `u = tan(γ/2)` and is solved exactly per case. Below the critical curvature the Möbius coordinate about the steady angle decays exponentially, and the swept half-angle is read as the angle between the ends of a straight segment that misses the origin, each end scaled by a positive factor so a long reverse never overflows. At the critical curvature `1 / (u − u*)` is linear in `s` and the same segment argument applies. Above it the solution winds, and its phase is unwrapped with a floor term so the angle is continuous through every half turn. This replaces numerical integration of the towed axle with a closed form per straight or arc leg.

## @evidence contracts/development/implementation.md#efficient-algorithms

Constant time per leg: a fixed number of trigonometric and exponential evaluations, independent of the distance travelled, so a long tow costs the same as a short one.
