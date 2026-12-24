import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { IPlainRange } from "./IPlainRange";
import type { ITimingCell } from "./ITimingCell";
import type { ITimingTrack } from "./ITimingTrack";
import type { ITrackRanges } from "./ITrackRanges";
import type { PathLimitKind } from "./PathLimitKind";
import { multiplyRanges } from "./multiplyRanges";
import { trackRanges } from "./trackRanges";

/**
 * Two shares of a limit between which a track stays from one second to another of one cell.
 *
 * All parts are ranges over the whole stretch, so nothing between two samples is
 * missed. For a stretch without length both are the share at that second itself.
 *
 * @param cubic The parameter over the seconds of the timing's piece.
 */
export function limitShareRange(
  track: ITimingTrack,
  { part, rises }: ITimingCell,
  by: PathLimitKind,
  cubic: Float64Array,
  from: number,
  to: number,
): IPlainRange {
  const { cubicRange, cubicValue }: typeof AutoMovieGeometryCubicPieceOperations = AutoMovieGeometryCubicPieceOperations;
  const begin: number = track.knots[part];
  const length: number = track.knots[part + 1] - begin;
  const place = (second: number): number =>
    Math.min(length, Math.max(0, cubicValue(cubic, 0, second) - begin));
  const { first, second, third }: ITrackRanges = trackRanges(
    track,
    part,
    place(from),
    place(to),
  );
  // What stands still keeps a limit of 0.
  const over = ({ least, greatest }: IPlainRange, limit: number): IPlainRange => ({
    least: least === 0 ? 0 : least / limit,
    greatest: greatest === 0 ? 0 : greatest / limit,
  });
  const turned = ({ least, greatest }: IPlainRange): IPlainRange => ({
    least: -greatest,
    greatest: -least,
  });
  const size = ({ least, greatest }: IPlainRange): IPlainRange => ({
    least: Math.max(0, least, -greatest),
    greatest: Math.max(greatest, -least),
  });
  const rate: IPlainRange = cubicRange(cubic, 0, from, to, 1);
  if (by === "speed")
    return over(size(multiplyRanges(first, rate)), track.speed);
  const change: IPlainRange = cubicRange(cubic, 0, from, to, 2);
  const square: IPlainRange = {
    least: Math.max(0, rate.least) ** 2,
    greatest: Math.max(rate.greatest, -rate.least) ** 2,
  };
  if (by === "jerk") {
    const jerk: number = 6 * cubic[3];
    const parts: readonly IPlainRange[] = [
      multiplyRanges(first, { least: jerk, greatest: jerk }),
      multiplyRanges(multiplyRanges(second, rate), {
        least: 3 * change.least,
        greatest: 3 * change.greatest,
      }),
      multiplyRanges(third, multiplyRanges(square, rate)),
    ];
    return over(
      size({
        least: parts.reduce(
          (sum: number, one: IPlainRange): number => sum + one.least,
          0,
        ),
        greatest: parts.reduce(
          (sum: number, one: IPlainRange): number => sum + one.greatest,
          0,
        ),
      }),
      track.jerk,
    );
  }
  const own: IPlainRange = multiplyRanges(first, change);
  const bend: IPlainRange = multiplyRanges(second, square);
  const upward: IPlainRange = {
    least: own.least + bend.least,
    greatest: own.greatest + bend.greatest,
  };
  const forward: IPlainRange = rises ? upward : turned(upward);
  return by === "acceleration"
    ? over(forward, track.gain)
    : over(turned(forward), track.braking);
}
