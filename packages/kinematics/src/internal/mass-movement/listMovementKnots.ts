import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { listCurveKnots } from "./listCurveKnots";
import { listMovingPieces } from "./listMovingPieces";
import { listPieceCurves } from "./listPieceCurves";

/** Share of a second below which two knots are one. */
const ROUNDING: number = AutoMovieGeometryMath.pow(2, -48);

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
  { start, end }: IAutoMovieMotionInterval,
  others: readonly number[] = [],
): readonly number[] {
  const own: readonly IAutoMovieResolvedPieces[] = listMovingPieces(
    staging,
    pieces,
    bodies,
  );
  const curves: readonly IAutoMovieStagedCurve[] = [
    ...more,
    ...own.flatMap(listPieceCurves),
  ];
  const seconds: readonly number[] = [
    ...others,
    ...own.flatMap(({ interval }) => [interval.start, interval.end]),
  ];
  const near: number = ROUNDING * Math.max(1, Math.abs(start), Math.abs(end));
  const inside: readonly number[] = [...seconds, ...curves.flatMap(listCurveKnots)]
    .filter((second) => second > start + near && second < end - near)
    .sort((a, b) => a - b);
  return [
    start,
    ...inside.filter((second, index) => index === 0 || second - inside[index - 1]! > near),
    end,
  ];
}
