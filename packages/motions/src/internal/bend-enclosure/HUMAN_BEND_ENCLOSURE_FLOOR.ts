/*
 * Closed-form enclosures of angles read from sinusoids of a swivel, the pieces
 * the elbow search's certified bounds are built from
 * (`AutoMovieMotionHumanBendBound`, `AutoMovieMotionHumanBendUnmadeBound`).
 *
 * A sinusoid `a + b cos θ + c sin θ` of a parameter `θ` (degrees) is `a + R
 * cos(θ − φ)` with `R = hypot(b, c)` and `φ = atan2(c, b)`: on an interval it
 * takes its maximum `a + R` where `φ` lies in it, its minimum `a − R` where `φ
 * + 180` does, and its values at the ends otherwise. An angle read as `asin(s)`
 * of one sinusoid is increasing in `s`, so it lies between the `asin` of that
 * range. An angle read as `atan2(y, x)` of two turns at `|x y' − y x'| / |v|² ≤
 * |v'| / |v|` with `v = (x, y)`, where `|v'| ≤ M`, the root sum of the four
 * cosine and sine coefficients squared; on an interval of half width `w`
 * radians about its middle `m`, `|v| ≥ r = |v(m)| − w M`, so where `r > 0` the
 * angle stays within `w M / r` of its value at `m`. An enclosure whose vector
 * may come nearer the origin than `FLOOR`, where the angle's reading turns
 * ill-conditioned and a decomposition pins it at gimbal lock, is refused, and
 * every enclosure is widened by `SLACK` degrees, far above the rounding of the
 * fits and the decompositions it encloses.
 */

/**
 * The least length of an angle's vector, or the projected cosine of a middle
 * angle, over which an enclosure is certified.
 */
export const HUMAN_BEND_ENCLOSURE_FLOOR: number = 1e-3;
