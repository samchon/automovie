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

interface IMovingPart {
  readonly interval: IAutoMovieMotionInterval;
  readonly curves: readonly IAutoMovieStagedCurve[];
}

interface IMovement {
  readonly parts: readonly IMovingPart[];
  readonly knots: readonly number[];
}

/** Share of a second below which two knots are one. */
const ROUNDING: number = AutoMovieGeometryMath.pow(2, -48);

/**
 * Collect the pieces that move the bodies and their holders with all their knots.
 *
 * The original intervals decide overlap even when neighbouring knots round together.
 */
export function selectMovement(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  bodies: Int32Array,
  more: readonly IAutoMovieStagedCurve[],
  { start, end }: IAutoMovieMotionInterval,
  others: readonly number[] = [],
): IMovement {
  const parts: readonly IMovingPart[] = listMovingPieces(staging, pieces, bodies)
    .map((one) => ({ interval: one.interval, curves: listPieceCurves(one) }));
  const near: number = ROUNDING * Math.max(1, Math.abs(start), Math.abs(end));
  const inside: number[] = [];
  const take = (second: number): void => {
    if (second > start + near && second < end - near) inside.push(second);
  };
  const takeKnots = (curve: IAutoMovieStagedCurve): void => {
    const { times, repeats } = curve;
    // Most curves of a long movement lie wholly before or behind the asked time.
    if (times[0]! >= end || (!repeats &&
      times[times.length -
      1]! <= start))
      return;
    for (const second of listCurveKnots(curve, start + near, end - near))
      take(second);
  };
  others.forEach(take);
  more.forEach(takeKnots);
  for (const { interval, curves } of parts) {
    take(interval.start);
    take(interval.end);
    curves.forEach(takeKnots);
  }
  inside.sort((a, b) => a - b);
  return {
    parts,
    knots: [
      start,
      ...inside.filter((second, index) => index === 0 || second - inside[index - 1]! > near),
      end,
    ],
  };
}
