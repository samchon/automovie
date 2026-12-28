import { GAUSS_LEGENDRE_4 } from "../motion-path/geometry/GAUSS_LEGENDRE_4";
import type { ITimingTrack } from "./ITimingTrack";
import { firstSlope } from "./firstSlope";

/**
 * The length or angle that a track goes between two parameters of one piece.
 *
 * A scalar cubic (`!track.along`) has polynomial derivative `c1 + 2*c2*u + 3*c3*u^2`,
 * whose integral over `[u0, u1]` is the exact closed form
 * `(u1 - u0) * (c1 + c2 * (u0 + u1) + c3 * (u0^2 + u0 * u1 + u1^2))`.
 * A curved track (`track.along`) integrates `sqrt(squaredSlopeAt)` by 4-point Gauss-Legendre.
 */
export function wayLength(
  track: ITimingTrack,
  piece: number,
  from: number,
  to: number,
): number {
  if (!track.along) {
    const knotStart: number = track.knots[piece]!;
    const knotEnd: number = track.knots[piece + 1]!;
    if (from >= knotStart && to <= knotEnd) {
      const u0: number = from - knotStart;
      const u1: number = to - knotStart;
      const at: number = 4 * piece;
      const { cubics } = track;
      const c1: number = cubics[at + 1]!;
      const c2: number = cubics[at + 2]!;
      const c3: number = cubics[at + 3]!;
      return 0 + (to - from) * (c1 + c2 * (u0 + u1) + c3 * (u0 * u0 + u0 * u1 + u1 * u1));
    }
  }
  const half: number = (to - from) / 2;
  let sum: number = 0;
  for (const [node, weight] of GAUSS_LEGENDRE_4)
    sum += weight * firstSlope(track, piece, from + half + half * node);
  return sum * half;
}
