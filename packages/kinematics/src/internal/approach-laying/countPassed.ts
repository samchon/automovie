import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve, IAutoMovieWorkObserver } from "@automovie/interface";

import type { ITrackLimits } from "./ITrackLimits";

/**
 * What the curve of one coordinate passes at any time: 0 for nothing, 1 for how fast it may go, 2 for its range
 * and 3 for both. No joint can be outside its range, so that weighs more.
 *
 * @param tolerance How far behind its range it still counts as inside.
 * @param work Charged the pieces before they are read.
 */
export function countPassed(
  { times, coefficients }: IAutoMovieStagedCurve,
  { speed, acceleration, least, most }: ITrackLimits,
  tolerance: number,
  work?: IAutoMovieWorkObserver,
): number {
  work?.debit("operations", times.length - 1);
  const { cubicAcceleration, cubicRange } = AutoMovieGeometryCubicPieceOperations;
  let [isTooFast, isOutside]: [boolean, boolean] = [false, false];
  for (let piece: number = 0; piece + 1 < times.length; ++piece) {
    const seconds: number = times[piece + 1]! - times[piece]!;
    // The acceleration of a cubic is greatest at one of its ends.
    const hardest: number = Math.max(
      ...[0, seconds].map((at) => Math.abs(cubicAcceleration(coefficients, 4 * piece, at))),
    );
    const rate = cubicRange(coefficients, 4 * piece, 0, seconds, 1);
    const value = cubicRange(coefficients, 4 * piece, 0, seconds);
    isTooFast ||=
      hardest > acceleration * WITHIN || Math.max(-rate.least, rate.greatest) > speed * WITHIN;
    isOutside ||=
      value.least < least - tolerance || value.greatest > most + tolerance;
  }
  return Number(isTooFast) + 2 * Number(isOutside);
}

/** A limit with the rounding of the numbers of a curve, far above theirs and far below what counts as a miss. */
const WITHIN: number = 1 + AutoMovieGeometryMath.pow(2, -30);
