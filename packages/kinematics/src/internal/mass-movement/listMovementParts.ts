import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IMovementPart } from "../least-work/IMovementPart";
import { changesDuring } from "./changesDuring";
import { listMovementKnots } from "./listMovementKnots";
import { listMovingPieces } from "./listMovingPieces";
import { listPieceCurves } from "./listPieceCurves";

/**
 * Cut an interval at every knot of what moves some bodies, and tell where nothing of it moves.
 *
 * @param more Further curves that count, such as those of what is applied.
 */
export function listMovementParts(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  bodies: Int32Array,
  more: readonly IAutoMovieStagedCurve[],
  interval: IAutoMovieMotionInterval,
): readonly IMovementPart[] {
  const own: readonly IAutoMovieResolvedPieces[] = listMovingPieces(
    staging,
    pieces,
    bodies,
  );
  const knots: readonly number[] = listMovementKnots(
    staging,
    pieces,
    bodies,
    more,
    interval,
  );
  return knots.slice(1).map((end, index): IMovementPart => {
    const start: number = knots[index]!;
    const curves: readonly IAutoMovieStagedCurve[] = [
      ...more,
      ...own
        .filter((one) => one.interval.start < end && one.interval.end > start)
        .flatMap(listPieceCurves),
    ];
    return {
      start,
      end,
      still: curves.every((curve) => !changesDuring(curve, { start, end })),
    };
  });
}
