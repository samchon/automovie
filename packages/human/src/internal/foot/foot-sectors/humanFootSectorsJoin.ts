import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanFootSectors,
} from "@automovie/interface";

import { HUMAN_FOOT_GEOMETRY_TWO_PI } from "../foot-geometry/HUMAN_FOOT_GEOMETRY_TWO_PI";
import { humanFootGeometryWrap } from "../foot-geometry/humanFootGeometryWrap";

/**
 * Pieces joined into a ring over their fixed shares.
 *
 * @param pieces The pieces in ring order.
 * @param shares Each piece's share of the ring's control points.
 * @param miss Told when a cleft lies outside the listed pieces, which then answer their nearest point.
 */
export function humanFootSectorsJoin(
  pieces: IAutoMovieHumanFootSectors.IPiece[],
  shares: readonly number[],
  miss?: IAutoMovieHumanFootSectors.JoinMiss,
): IAutoMovieHumanFootSectors.ISectors {
  const total: number = shares.reduce(
    (s: number, n: number): number => s + n,
    0,
  );
  const starts: number[] = [0];
  for (const n of shares) starts.push(starts[starts.length - 1]! + n);
  function pointOf(
    p: IAutoMovieHumanFootSectors.IPiece,
    f: number,
  ): AutoMovieVector2Tuple {
    const L: number = p.lengths[p.lengths.length - 1]!;
    const target: number = Math.min(1, Math.max(0, f)) * L;
    let lo: number = 0;
    let hi: number = p.lengths.length - 1;
    while (hi - lo > 1) {
      const m: number = (lo + hi) >> 1;
      if (p.lengths[m]! <= target) lo = m;
      else hi = m;
    }
    const w: number =
      (target - p.lengths[lo]!) / (p.lengths[hi]! - p.lengths[lo]! || 1);
    const a: AutoMovieVector2Tuple = p.points[lo]!;
    const b: AutoMovieVector2Tuple = p.points[hi]!;
    return [a[0] + w * (b[0] - a[0]), a[1] + w * (b[1] - a[1])];
  }
  return {
    at: (t: number): AutoMovieVector2Tuple => {
      const x: number = (humanFootGeometryWrap(t) / HUMAN_FOOT_GEOMETRY_TWO_PI) * total;
      let i: number = 0;
      while (i + 1 < shares.length && x >= starts[i + 1]!) i++;
      return pointOf(pieces[i]!, (x - starts[i]!) / shares[i]!);
    },
    start: (index: number): number => (starts[index]! / total) * HUMAN_FOOT_GEOMETRY_TWO_PI,
    find: (v: number, list: number[]): number => {
      // The nearest point of the listed pieces across, for a cleft the
      // ring does not reach: the web then pinches at the ring's own edge.
      let nearest: number = 0;
      let gap: number = Infinity;
      for (const i of list) {
        const p: IAutoMovieHumanFootSectors.IPiece = pieces[i]!;
        const L: number = p.lengths[p.lengths.length - 1]!;
        for (let j: number = 0; j < p.points.length; j++) {
          const a: AutoMovieVector2Tuple = p.points[j]!;
          const b: AutoMovieVector2Tuple | undefined = p.points[j + 1];

          // Every vertex is a candidate, including a terminal endpoint and
          // an exact hit on a segment with constant across coordinate.
          if (a[0] === v)
            return humanFootGeometryWrap(
              ((starts[i]! + (p.lengths[j]! / L) * shares[i]!) / total) *
                HUMAN_FOOT_GEOMETRY_TWO_PI,
            );
          if (
            b !== undefined &&
            (a[0] - v) * (b[0] - v) <= 0 &&
            a[0] !== b[0]
          ) {
            const w: number = (v - a[0]) / (b[0] - a[0]);
            const f: number =
              (p.lengths[j]! + w * (p.lengths[j + 1]! - p.lengths[j]!)) / L;
            return humanFootGeometryWrap(((starts[i]! + f * shares[i]!) / total) * HUMAN_FOOT_GEOMETRY_TWO_PI);
          }
          if (Math.abs(a[0] - v) < gap) {
            gap = Math.abs(a[0] - v);
            nearest = humanFootGeometryWrap(
              ((starts[i]! + (p.lengths[j]! / L) * shares[i]!) / total) *
                HUMAN_FOOT_GEOMETRY_TWO_PI,
            );
          }
        }
      }
      miss?.(
        `a cleft at ${v.toFixed(2)} mm across lies ${gap.toFixed(2)} mm outside the web ring's pieces ${list.join(", ")}`,
      );
      return nearest;
    },
  };
}
