import type { ITimingTrack } from "./ITimingTrack";

/** Squared slope along a length or an angle, at a local parameter of one piece. */
export function squaredSlopeAt(
  { cubics, squares }: ITimingTrack,
  piece: number,
  u: number,
): number {
  const at: number = 4 * piece;
  return squares[piece]! + 2 * u *
    (cubics[at]! +
      u * (cubics[at +
      1]! +
      u * (cubics[at +
      2]! +
      u * cubics[at +
      3]!)));
}
