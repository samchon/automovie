import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { ITimingRow } from "./ITimingRow";
import type { ITimingTrack } from "./ITimingTrack";
import type { ITrackRanges } from "./ITrackRanges";
import { bernsteinCoefficients } from "./bernsteinCoefficients";
import { speedRows } from "./speedRows";
import { trackPiece } from "./trackPiece";
import { trackRanges } from "./trackRanges";

/**
 * The bounds of one cell for a place or an attitude, along its length or angle.
 *
 * With `l` the slope, `Q` its square and `C` half the change of `Q`, the acceleration
 * along the length times `l` is `Q u + C x`, for the acceleration `u` and the squared
 * rate `x` of the parameter. That is a quartic of the place in the cell and linear in the
 * squared rates at both ends. It has to stay below the limit times `l`. For `l` stands
 * the chord between both ends, lowered by the most that the slope can hang below it, or
 * its least value when that is more in the mean.
 */
export function lengthRows(
  track: ITimingTrack,
  from: number,
  to: number,
): readonly ITimingRow[] {
  const { index, knots, cubics, squares, speed, gain, braking }: ITimingTrack = track;
  const width: number = to - from;
  const piece: number = trackPiece(knots, from + width / 2);
  const [k0, k1, k2, k3]: Float64Array = cubics.subarray(
    4 * piece,
    4 * piece + 4,
  );
  const at: number = from - knots[piece];
  const square: number = squares[piece] +
    2 * at * (k0 +
    at * (k1 +
    at * (k2 +
    at * k3)));
  // Half the change of the squared slope, over the share of the cell.
  const change: Float64Array = new Float64Array(4);
  AutoMovieGeometryCubicPieceOperations.restartCubicPiece(
    change,
    0,
    Float64Array.of(k0, 2 * k1, 3 * k2, 4 * k3),
    0,
    at,
  );
  let scale: number = 1;
  for (let power: number = 0; power < 4; ++power) {
    change[power] *= scale;
    scale *= width;
  }

  const last: readonly number[] = [
    square / (2 * width),
    ...Array.from(change, (term: number, power: number): number => (term * (power + 2)) / (power + 1)),
  ];
  const first: readonly number[] = last.map(
    (term: number, power: number): number => (power < 4 ? change[power] : 0) - term,
  );
  const [lefts, rights]: readonly (readonly number[])[] = [
    bernsteinCoefficients(first),
    bernsteinCoefficients(last),
  ];

  const { first: slopes, third }: ITrackRanges = trackRanges(
    track,
    piece,
    at,
    at + width,
  );
  const wide: readonly number[] = bernsteinCoefficients([
    square,
    ...Array.from(change, (term: number, power: number): number => (2 * width * term) / (power + 1)),
  ]);
  const hang: number = (width ** 2 /
    8) *
    Math.max(Math.abs(third.least), Math.abs(third.greatest));
  const ends: readonly [number, number] = [
    Math.sqrt(wide[0]) - hang,
    Math.sqrt(wide[4]) - hang,
  ];
  const chord: boolean = Math.min(...ends) > 0 &&
    (ends[0] +
    ends[1]) / 2 > slopes.least;
  const rows: ITimingRow[] = [];
  for (let j: number = 0; j <= 4; ++j) {
    const slope: number = chord
      ? ends[0] + ((ends[1] - ends[0]) * j) / 4
      : slopes.least;
    if (gain < Infinity)
      rows.push({ left: lefts[j] / (gain * slope), right: rights[j] / (gain * slope), track: index, by: "acceleration" });
    if (braking < Infinity)
      rows.push({ left: -lefts[j] / (braking * slope), right: -rights[j] / (braking * slope), track: index, by: "braking" });
  }
  return [...rows, ...speedRows(index, wide, speed)];
}
