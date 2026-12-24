import type { ITimingTrack } from "./ITimingTrack";
import { slopeAt } from "./slopeAt";

/** Places of the Gauss rule with four points in (-1, 1), and their weights. */
const FOUR_POINTS: readonly (readonly [number, number])[] = [-1, 1].flatMap(
  (side: number) =>
    [-1, 1].map((outer: number): readonly [number, number] => [
      side * Math.sqrt(3 / 7 + (outer * 2 * Math.sqrt(6 / 5)) / 7),
      (18 - outer * Math.sqrt(30)) / 36,
    ]),
);

/** The length or angle that a track goes between two parameters of one piece. */
export function wayLength(
  track: ITimingTrack,
  piece: number,
  from: number,
  to: number,
): number {
  const half: number = (to - from) / 2;
  let sum: number = 0;
  for (const [node, weight] of FOUR_POINTS)
    sum += weight * slopeAt(track, piece, from + half + half * node)[0];
  return sum * half;
}
