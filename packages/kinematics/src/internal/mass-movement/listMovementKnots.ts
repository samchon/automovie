import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { selectMovement } from "./selectMovement";

/**
 * List the seconds at which any curve that moves some bodies begins a new piece, with both
 * ends of the interval, rising.
 *
 * The curves of what holds them count too.
 *
 * @param more Further curves, such as those of what is applied.
 * @param others Further seconds.
 */
export function listMovementKnots(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  bodies: Int32Array,
  more: readonly IAutoMovieStagedCurve[],
  interval: IAutoMovieMotionInterval,
  others: readonly number[] = [],
): readonly number[] {
  return selectMovement(staging, pieces, bodies, more, interval, others).knots;
}
