import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { ITrackLimits } from "./ITrackLimits";

/** Whether the curve of one coordinate stays within its limits all the time. */
export function keepsLimits(
  { times, coefficients }: IAutoMovieStagedCurve,
  { speed, acceleration }: ITrackLimits,
): boolean {
  const { cubicAcceleration, cubicRange } = AutoMovieGeometryCubicPieceOperations;
  for (let piece: number = 0; piece + 1 < times.length; ++piece) {
    const seconds: number = times[piece + 1]! - times[piece]!;
    // The acceleration of a cubic is greatest at one of its ends.
    const hardest: number = Math.max(...[0, seconds].map((at) => Math.abs(cubicAcceleration(coefficients, 4 * piece, at))));
    if (hardest > acceleration * WITHIN) return false;
    const { least, greatest } = cubicRange(coefficients, 4 * piece, 0, seconds, 1);
    if (Math.max(-least, greatest) > speed * WITHIN) return false;
  }
  return true;
}

/** A limit with the rounding of the numbers of a curve, far above theirs and far below what counts as a miss. */
const WITHIN: number = 1 + AutoMovieGeometryMath.pow(2, -30);
