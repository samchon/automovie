import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { NEAREST } from "./NEAREST";
import { scalarPieces } from "./scalarPieces";

/**
 * Let a curve of one number that holds a value up to a second set out from there at rest.
 *
 * The cubic behind that second takes the same end at the same rate, and only its first rate
 * becomes 0. That moves it by the rate times `h * u * (1 - u)^2`, which is `4 / 27` of the rate
 * and its seconds at most. A longer cubic is cut where this reaches the error, and the rest of it
 * stays as it is.
 *
 * @param second The knot up to which the value is held. Where there is none, nothing changes.
 * @param error Greatest change of a value.
 * @returns The same curve where it sets out at rest already, or where the error leaves too few seconds.
 */
export function leaveHeld(
  curve: IAutoMovieStagedCurve,
  second: number,
  error: number,
): IAutoMovieStagedCurve {
  const { cubicRate, cubicValue, restartCubicPiece, writeCubicPiece } = AutoMovieGeometryCubicPieceOperations;
  const { times, coefficients } = curve;
  const piece: number = times.indexOf(second);
  if (piece <= 0 || piece === times.length - 1) return curve;
  const offset: number = 4 * piece;
  const rate: number = Math.abs(coefficients[offset + 1]!);
  const whole: number = times[piece + 1]! - second;
  // A rate of 0 leaves all seconds.
  const most: number = (27 * error) / (4 * rate);
  if (rate === 0 || most < NEAREST) return curve;

  const cut: boolean = most < whole;
  const knot: number = cut
    ? second + Math.min(most, whole / 2)
    : times[piece + 1]!;
  const seconds: number = knot - second;
  const knots: readonly number[] = [
    ...times.slice(0, piece + 1),
    ...(cut ? [knot] : []),
    ...times.slice(piece + 1),
  ];
  const cubics: Float64Array = new Float64Array(4 * (knots.length - 1));
  cubics.set(coefficients.subarray(0, offset));
  cubics.set(coefficients.subarray(offset + 4), offset + (cut ? 8 : 4));
  if (cut) restartCubicPiece(cubics, offset + 4, coefficients, offset, seconds);
  writeCubicPiece(
    cubics,
    offset,
    seconds,
    coefficients[offset]!,
    0,
    cubicValue(coefficients, offset, seconds),
    cubicRate(coefficients, offset, seconds),
  );
  return scalarPieces(knots, cubics);
}
