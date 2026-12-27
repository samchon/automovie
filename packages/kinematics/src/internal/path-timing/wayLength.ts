import { GAUSS_LEGENDRE_4 } from "../motion-path/geometry/GAUSS_LEGENDRE_4";
import type { ITimingTrack } from "./ITimingTrack";
import { firstSlope } from "./firstSlope";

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
    sum += weight * firstSlope(track, piece, from + half + half * node);
  return sum * half;
}
