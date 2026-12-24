import type { IPlainRange } from "./IPlainRange";
import type { ITimingTrack } from "./ITimingTrack";
import { trackPiece } from "./trackPiece";
import { trackRanges } from "./trackRanges";

/** The range of a track's slope between two parameters. */
export function slopeRange(
  track: ITimingTrack,
  from: number,
  to: number,
): IPlainRange {
  const { knots }: ITimingTrack = track;
  let least: number = Infinity;
  let greatest: number = -Infinity;
  for (
    let piece: number = trackPiece(knots, from);
    piece < knots.length - 1 && knots[piece] < to;
    ++piece
  ) {
    const { first } = trackRanges(
      track,
      piece,
      Math.max(0, from - knots[piece]),
      Math.min(to, knots[piece + 1]) - knots[piece],
    );
    least = Math.min(least, first.least);
    greatest = Math.max(greatest, first.greatest);
  }
  return { least, greatest };
}
