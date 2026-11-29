# src/motion/AutoMovieEngineMotionProfile.ts#AutoMovieEngineMotionProfile.prepare

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states when each variant ends, that pendulum values are degrees about the rest, that the plan copies the profile's numbers, and every refusal: an empty minimum-jerk window, a cap, frequency or body figure that is not positive, and a release 180 degrees or more from rest.

## @evidence contracts/development/implementation.md#principled-implementation

Each variant is its closed form. Minimum jerk is Flash and Hogan's quintic through the engine's one `minimumJerk` owner, with derivatives divided by the window and its square. The trapezoid reaches the rate cap after `v / a` when `D a >= v^2`, else peaks at `sqrt(D a)`. The double-S follows Biagiotti and Melchiorri (2008, equations 3.25 to 3.30) for zero boundary rates: ramp `a / j` or `sqrt(v / j)`, then, when no cruise is left, the acceleration phase solving `a (Ta - Tj) Ta = D`, or two ramps of `cbrt(D / 2 j)` when that leaves no constant stretch. Both rest-to-rest moves evaluate their braking half as the acceleration phase mirrored from the end, so they land on the target value at rest exactly. The closer is the critically damped solution `to + gap (1 + ω τ) e^(-ω τ)` with analytic derivatives. The pendulum is `sin(θ / 2) = k cd(ω t | m)` (Lawden 1989; DLMF 22.19.2) with rate `-2 k k' ω sd`, its argument reduced modulo `4 K` and reflected into one quarter period before Cephes's AGM-based Jacobi functions are read, so its error does not grow with time (G13). Positive caps and the libration well are the domain conditions the types cannot express, so they are the only runtime checks.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation does all per-profile work once: segment times, the elliptic parameter and complete integral. A sample is constant work: a few polynomial terms, one exponential, or one Jacobi evaluation of at most eight AGM steps. Nothing is retained beyond the plan's captured numbers, and samples write no state.

# src/motion/AutoMovieEngineMotionProfile.ts#AutoMovieEngineMotionProfile.frequency

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc gives the formula, standard gravity, the positive inputs and the unit of the result.

## @evidence contracts/development/implementation.md#principled-implementation

`ω = sqrt(m g A / I)` is the small-swing frequency of the rigid pendulum equation; the product is formed in the archetype track's order so both agree to the bit, and gravity comes from its one owner, `AutoMovieEngineGravity.STANDARD`.

## @evidence contracts/development/implementation.md#efficient-algorithms

Three multiplications, a division and a square root; no allocation.

# src/motion/AutoMovieEngineMotionProfile.ts#AutoMovieEngineMotionProfile.period

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc gives the exact period, its source, its small-swing limit, its growth toward the inverted balance and its refusals.

## @evidence contracts/development/implementation.md#principled-implementation

The libration repeats every `4 K(m)` of `ω t` with `m = sin^2(θ0 / 2)` (DLMF 22.19.2); `K` is read through `ellpk` with the complementary parameter `cos^2(θ0 / 2)` taken from the cosine directly, so a small swing loses nothing to `1 - k^2`.

## @evidence contracts/development/implementation.md#efficient-algorithms

One admission and one complete-integral evaluation by Cephes's polynomial approximation; no iteration.
