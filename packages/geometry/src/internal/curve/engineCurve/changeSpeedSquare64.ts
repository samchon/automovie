/**
 * Bound how far the square of `q0 + q1 z + q2 z^2` moves from its middle value where `|z|` is at
 * most a radius, for real and complex `z`.
 *
 * Each argument `qij` is the product of the coefficients `qi` and `qj`. Rounding is not in the bound.
 */
export function changeSpeedSquare64(
  radius: number,
  q01: number,
  q02: number,
  q11: number,
  q12: number,
  q22: number,
): number {
  return radius *
    (2 * Math.abs(q01) +
      radius *
        (Math.abs(q11 + 2 * q02) +
          radius * (2 * Math.abs(q12) + radius * q22)));
}
