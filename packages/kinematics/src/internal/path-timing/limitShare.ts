import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { IPlainRange } from "./IPlainRange";
import type { ITimingCell } from "./ITimingCell";
import type { ITimingTrack } from "./ITimingTrack";
import type { ITrackRanges } from "./ITrackRanges";
import type { PathLimitKind } from "./PathLimitKind";
import { multiplyRanges } from "./multiplyRanges";
import { trackRanges } from "./trackRanges";

/**
 * A share of a limit that is nowhere exceeded between two seconds of one cell.
 *
 * All parts are ranges over the whole stretch, so nothing between two samples is
 * missed. For a stretch without length it is the share at that second itself.
 *
 * @param cubic The parameter over the seconds of the timing's piece.
 */
export function limitShare(
  track: ITimingTrack,
  { part, rises }: ITimingCell,
  by: PathLimitKind,
  cubic: Float64Array,
  from: number,
  to: number,
): number {
  const { cubicRange, cubicValue }: typeof AutoMovieGeometryCubicPieceOperations = AutoMovieGeometryCubicPieceOperations;
  const begin: number = track.knots[part];
  const length: number = track.knots[part + 1] - begin;
  const place = (second: number): number =>
    Math.min(length, Math.max(0, cubicValue(cubic, 0, second) - begin));
  const { first, second, third }: ITrackRanges = trackRanges(track, part, place(from), place(to));
  // What stands still keeps a limit of 0.
  const over = (value: number, limit: number): number => (value === 0 ? 0 : value / limit);
  const rate: IPlainRange = cubicRange(cubic, 0, from, to, 1);
  if (by === "speed") {
    const speed: IPlainRange = multiplyRanges(first, rate);
    return over(Math.max(speed.greatest, -speed.least), track.speed);
  }
  const change: IPlainRange = cubicRange(cubic, 0, from, to, 2);
  const square: IPlainRange = {
    least: Math.max(0, rate.least) ** 2,
    greatest: Math.max(rate.greatest, -rate.least) ** 2,
  };
  if (by === "jerk") {
    const jerk: number = 6 * cubic[3];
    const parts: readonly IPlainRange[] = [
      multiplyRanges(first, { least: jerk, greatest: jerk }),
      multiplyRanges(multiplyRanges(second, rate), { least: 3 * change.least, greatest: 3 * change.greatest }),
      multiplyRanges(third, multiplyRanges(square, rate)),
    ];
    const least: number = parts.reduce((sum: number, one: IPlainRange): number => sum + one.least, 0);
    const greatest: number = parts.reduce((sum: number, one: IPlainRange): number => sum + one.greatest, 0);
    return over(Math.max(greatest, -least), track.jerk);
  }
  const own: IPlainRange = multiplyRanges(first, change);
  const bend: IPlainRange = multiplyRanges(second, square);
  const forward: number = rises ? own.greatest + bend.greatest : -(own.least + bend.least);
  const backward: number = rises ? -(own.least + bend.least) : own.greatest + bend.greatest;
  return by === "acceleration" ? over(forward, track.gain) : over(backward, track.braking);
}
