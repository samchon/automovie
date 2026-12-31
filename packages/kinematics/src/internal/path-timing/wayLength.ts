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
 * Where a piece keeps one line (`track.turns`), the sum is split at its turns. The speed is
 * a quadratic on each side, which four nodes integrate exactly.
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
  const turns: readonly number[] | undefined = track.turns?.[piece];
  if (turns === undefined || turns.length === 0) return integrate(track, piece, from, to);
  // Between two turns the speed is one polynomial, which the sum integrates exactly.
  const knot: number = track.knots[piece]!;
  let begin: number = from;
  let length: number = 0;
  for (const turn of turns) {
    const at: number = knot + turn;
    if (at <= begin || at >= to) continue;
    length += integrate(track, piece, begin, at);
    begin = at;
  }
  return length + integrate(track, piece, begin, to);
}

/** The slope summed by four Gauss-Legendre nodes. */
function integrate(
  track: ITimingTrack,
  piece: number,
  from: number,
  to: number,
): number {
  const half: number = (to - from) / 2;
  let sum: number = 0;
  for (const [node, weight] of GAUSS_LEGENDRE_4)
    sum += weight * firstSlope(track, piece, from + half + half * node);
  return sum * half;
}
