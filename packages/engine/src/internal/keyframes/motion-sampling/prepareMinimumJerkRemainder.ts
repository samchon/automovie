/**
 * Prepare the minimum-jerk share's quadratic factor `10 - 15 u + 6 u^2`, so
 * that `s(u) = u^3 (10 - 15 u + 6 u^2)`.
 *
 * A caller that keeps the cube separate, as scale-aware or logarithmic
 * arithmetic does for tiny phases, reads the same polynomial as the share
 * without underflowing it. The factor falls from 10 at zero to 1 at one.
 *
 * @returns The reader of a normalized time, inside [0, 1] for a point on the
 *   profile: the factor, between 1 and 10 on [0, 1].
 */
export function prepareMinimumJerkRemainder(): (u: number) => number {
  return (u: number): number => 10 - 15 * u + 6 * u * u;
}
