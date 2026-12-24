import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Bound how far the pieces of a hanging cord without stiffness lie from its curve.
 *
 * A cord of the length `L` between two places that are `w` apart sideways and `v` in height
 * hangs in a catenary with `√(L² − v²) / w = sinh(u) / u`. Its greatest curvature is `2 u / w`.
 * The first terms of the series, `1 + u² / 6 + u⁴ / 120`, are no more than `sinh(u) / u`, so
 * their root is no less than `u`. A chord of the length `p` misses a curve of the curvature
 * `κ` by `p² κ / 8`. Where the cord hangs folded, a corner lies within a piece, and the miss
 * is at most half of it.
 *
 * @param length Length between both places, metres.
 * @param piece Length of one piece, metres.
 * @returns The greatest miss at rest, metres.
 */
export function cordError(from: IAutoMovieVector3, to: IAutoMovieVector3, length: number, piece: number): number {
  const rise: number = to.y - from.y;
  const wide: number = Math.sqrt((to.x - from.x) ** 2 + (to.z - from.z) ** 2);
  if (wide === 0) return length > Math.abs(rise) ? piece / 2 : 0;
  const slack: number = Math.max(1, Math.sqrt(Math.max(0, length * length - rise * rise)) / wide) - 1;
  const half: number = Math.sqrt(Math.sqrt(100 + 120 * slack) - 10);
  return Math.min(piece / 2, (piece * piece * half) / (4 * wide));
}
