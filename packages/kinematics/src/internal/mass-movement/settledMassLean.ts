import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IMassPoint } from "./IMassPoint";
import type { solveMassLean } from "./solveMassLean";

/**
 * Bound the change of a pressure solution across one common piece.
 *
 * Its difference d satisfies d'' = w²(d - q), where q is the change of quadratic load.
 * Project onto any unit direction. With endpoint bound D and |q| <= F, both max(D,F)
 * and D + w² F t(T-t)/2 dominate the projection by the maximum principle. The latter
 * matters on short pieces where a large load change barely moves the centre.
 */
export function settledMassLean(
  prior: IPiece,
  next: IPiece,
  before: (second: number) => IMassPoint,
  after: (second: number) => IMassPoint,
  limit: number,
): boolean {
  const { seconds, speed, load } = next;
  if (!load || !prior.load) return false;
  const start = difference(before(0).place, after(0).place);
  if (start > limit) return false;
  const end = difference(before(seconds).place, after(seconds).place);
  const edge = Math.max(start, end);
  if (edge > limit) return false;
  const bend = difference(prior.load[2], load[2]);
  const rate = upper(difference(prior.load[1], load[1]) + upper(seconds * bend));
  const force = upper(difference(prior.load[0], load[0]) + upper(seconds * rate));
  if (force <= limit) return true;
  const span = upper(speed * seconds);
  return upper(edge + upper(upper(upper(span * span) * force) / 8)) <= limit;
}

type IPiece = Parameters<typeof solveMassLean>[0][number];

/** The one-norm bounds every projection without a rounded square root. */
function difference(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  const x = upper(Math.abs(a.x - b.x));
  const y = upper(Math.abs(a.y - b.y));
  const z = upper(Math.abs(a.z - b.z));
  return upper(upper(x + y) + z);
}

/** Nonnegative arithmetic only. An unrepresentable bound cannot establish agreement. */
function upper(value: number): number {
  return value >= 0 && value < Number.MAX_VALUE
    ? AutoMovieGeometryMath.adjacentFloat64(value, true)
    : Infinity;
}
