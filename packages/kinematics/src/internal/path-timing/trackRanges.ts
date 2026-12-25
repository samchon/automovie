import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { IPlainRange } from "./IPlainRange";
import type { ITimingTrack } from "./ITimingTrack";
import type { ITrackRanges } from "./ITrackRanges";

/**
 * The ranges of a track's derivatives from one parameter to another in one piece.
 *
 * Those of a number are exact. That of a slope along a length is its middle value and
 * the greatest change to both sides, so it is narrow where the slope hardly changes. Its
 * two changes follow from the derivatives of its square: with `C` half the change of the
 * square and `l` the slope, the first is `C / l` and the second `(C' - (C / l)^2) / l`.
 * At a single parameter all three are exact.
 *
 * @param from Parameter since the begin of the piece, as is `to`.
 */
export function trackRanges(
  { along, cubics, squares }: ITimingTrack,
  piece: number,
  from: number,
  to: number,
): ITrackRanges {
  const { cubicRange }: typeof AutoMovieGeometryCubicPieceOperations = AutoMovieGeometryCubicPieceOperations;
  const at: number = 4 * piece;
  if (!along) {
    const third: number = 6 * cubics[at + 3];
    return {
      first: cubicRange(cubics, at, from, to, 1),
      second: cubicRange(cubics, at, from, to, 2),
      third: { least: third, greatest: third },
    };
  }
  // Half the change of the squared slope, a cubic of the parameter.
  const half: Float64Array = Float64Array.of(
    cubics[at],
    2 * cubics[at + 1],
    3 * cubics[at + 2],
    4 * cubics[at + 3],
  );
  const change: IPlainRange = cubicRange(half, 0, from, to);
  const middle: number = (from + to) / 2;
  const square: number = squares[piece] + 2 * middle *
    (cubics[at] +
      middle * (cubics[at +
      1] +
      middle * (cubics[at +
      2] +
      middle * cubics[at +
      3])));
  const room: number = (to -
    from) *
    Math.max(Math.abs(change.least), Math.abs(change.greatest));
  const first: IPlainRange = {
    least: Math.sqrt(Math.max(0, square - room)),
    greatest: Math.sqrt(square + room),
  };
  const divided = ({ least, greatest }: IPlainRange): IPlainRange => ({
    least: least / (least < 0 ? first.least : first.greatest),
    greatest: greatest / (greatest > 0 ? first.least : first.greatest),
  });
  const second: IPlainRange = divided(change);
  const bend: IPlainRange = cubicRange(half, 0, from, to, 1);
  const nearest: number = second.least <= 0 && second.greatest >= 0
    ? 0
    : Math.min(Math.abs(second.least), Math.abs(second.greatest));
  return {
    first,
    second,
    third: divided({
      least: bend.least - Math.max(Math.abs(second.least), Math.abs(second.greatest)) ** 2,
      greatest: bend.greatest - nearest ** 2,
    }),
  };
}
