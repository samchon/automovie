import type { ITimingTrack } from "./ITimingTrack";
import { squaredSlopeAt } from "./squaredSlopeAt";

/**
 * The first derivative alone at one parameter. Use the order of operations
 * of the point ranges, including the signed zero in the scalar derivative.
 */
export function firstSlope(
  track: ITimingTrack,
  piece: number,
  place: number,
): number {
  const { knots, cubics } = track;
  const u: number = Math.max(
    0,
    Math.min(knots[piece + 1]!, place) - knots[piece]!,
  );
  const at: number = 4 * piece;
  if (!track.along)
    return ((0 * u +
      3 * cubics[at +
      3]!) * u +
      2 * cubics[at +
      2]!) * u +
      cubics[at +
      1]!;
  return Math.sqrt(Math.max(0, squaredSlopeAt(track, piece, (u + u) / 2)));
}
