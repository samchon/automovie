import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Bound the greatest curvature of a hanging cord without stiffness.
 *
 * A cord of the length `L` between two places that are `w` apart sideways and `v` in height
 * hangs in a catenary with `√(L² − v²) / w = sinh(u) / u`. Its greatest curvature is `2 u / w`.
 * The first terms of the series, `1 + u² / 6 + u⁴ / 120`, are no more than `sinh(u) / u`, so
 * their root is no less than `u`.
 *
 * @param length Length between both places, metres.
 * @returns The bound for each metre: 0 on a tight cord, and infinity where it hangs folded.
 */
export function cordCurvature(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  length: number,
): number {
  const rise: number = to.y - from.y;
  const wide: number = Math.sqrt((to.x - from.x) ** 2 + (to.z - from.z) ** 2);
  if (wide === 0) return length > Math.abs(rise) ? Infinity : 0;
  const slack: number = Math.max(1, Math.sqrt(Math.max(0, length * length - rise * rise)) / wide) -
    1;
  return (2 * Math.sqrt(Math.sqrt(100 + 120 * slack) - 10)) / wide;
}
