import type { ITimingTrack } from "./ITimingTrack";
import type { ITrackRanges } from "./ITrackRanges";
import { trackRanges } from "./trackRanges";

/**
 * Slope of a track and its first two changes at one parameter of a piece.
 *
 * @param place The parameter itself, not counted from the begin of the piece.
 */
export function slopeAt(
  track: ITimingTrack,
  piece: number,
  place: number,
): readonly [slope: number, change: number, bend: number] {
  const at: number = Math.max(
    0,
    Math.min(track.knots[piece + 1], place) - track.knots[piece],
  );
  const { first, second, third }: ITrackRanges = trackRanges(
    track,
    piece,
    at,
    at,
  );
  return [first.least, second.least, third.least];
}
