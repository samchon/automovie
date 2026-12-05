/**
 * A single rise and fall over the stroke, `sin^2(pi u)`.
 * Parameter u: Stroke share.
 * Returns: The signal in [0, 1]; 0 at and outside the stroke's ends.
 */
export function bump(u: number): number {
  return u > 0 && u < 1 ? Math.sin(Math.PI * u) ** 2 : 0;
}
