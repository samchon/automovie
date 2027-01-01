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
  const maxRate = speed * WITHIN;
  const maxChange = acceleration * WITHIN;
  const low = least - tolerance;
  const high = most + tolerance;
  let checkRate = maxRate !== Infinity || maxChange !== Infinity;
  let checkValue = low !== -Infinity || high !== Infinity;
  let passed = 0;
  for (let piece: number = 0; piece + 1 < times.length; ++piece) {
    if (!checkRate && !checkValue) break;
    const seconds: number = times[piece + 1]! - times[piece]!;
    const offset = 4 * piece;
    // Holds and straight segments have no interior turn in either range.
    if (
      coefficients[offset + 2] === 0 &&
      coefficients[offset + 3] === 0 &&
      seconds >= 0 &&
      // Keep the full evaluation if the duration or a fitted slope overflowed.
      seconds < Infinity &&
      !AutoMovieGeometryMath.overflowsBinary64(coefficients[offset + 1]!)
    ) {
      const rate = coefficients[offset + 1]!;
      if (checkRate && (maxChange < 0 || Math.abs(rate) > maxRate)) {
        passed |= 1;
        checkRate = false;
      }
      if (checkValue) {
        const start = coefficients[offset]!;
        const end = rate * seconds + start;
        if (start < low || start > high || end < low || end > high) {
          passed |= 2;
          checkValue = false;
        }
      }
      continue;
    }
    if (checkRate) {
      // The acceleration of a cubic is greatest at one of its ends.
      let tooFast = maxChange !== Infinity && Math.max(
        Math.abs(cubicAcceleration(coefficients, offset, 0)),
        Math.abs(cubicAcceleration(coefficients, offset, seconds)),
      ) > maxChange;
      if (!tooFast && maxRate !== Infinity) {
        const rate = cubicRange(coefficients, offset, 0, seconds, 1);
        tooFast = Math.max(-rate.least, rate.greatest) > maxRate;
      }
      if (tooFast) {
        passed |= 1;
        checkRate = false;
      }
    }
    if (checkValue) {
      const value = cubicRange(coefficients, offset, 0, seconds);
      if (value.least < low || value.greatest > high) {
        passed |= 2;
        checkValue = false;
      }
    }
  }
  return passed;
}

/** A limit with the rounding of the numbers of a curve, far above theirs and far below what counts as a miss. */
const WITHIN: number = 1 + AutoMovieGeometryMath.pow(2, -30);
