/**
 * Projected cosine at or below which the gimbal rule pins an outer angle.
 *
 * About 1.5e-8, the square root of the unit roundoff `e`. Outer angles read
 * from entries of size `c` are uncertain by `e / c`, while pinning one costs
 * `c` times the pinned angle; the errors meet at `c = sqrt(e)`. A narrower
 * band leaves outer angles of rounding noise, so an elbow held at a right
 * angle read a different forearm twist every call. Turns from about a
 * millionth of a degree off the right angle stay resolved.
 */
export const GIMBAL_COSINE_EPSILON: number = Math.sqrt(Number.EPSILON);
