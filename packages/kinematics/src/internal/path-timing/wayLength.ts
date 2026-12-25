import { GAUSS_LEGENDRE_4 } from "../motion-path/geometry/GAUSS_LEGENDRE_4";
import type { ITimingTrack } from "./ITimingTrack";
import { slopeAt } from "./slopeAt";

/** The length or angle that a track goes between two parameters of one piece. */
export function wayLength(
  track: ITimingTrack,
  piece: number,
  from: number,
  to: number,
): number {
  const half: number = (to - from) / 2;
  let sum: number = 0;
  for (const [node, weight] of GAUSS_LEGENDRE_4)
    sum += weight * slopeAt(track, piece, from + half + half * node)[0];
  return sum * half;
}
