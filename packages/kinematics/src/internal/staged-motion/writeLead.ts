import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSchedule,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IRelationShare } from "../solve-order/IRelationShare";
import { holdValue } from "./holdValue";

/**
 * Write the share that a relation gives over one phase as a curve of one piece, or
 * `null` for a stated curve.
 *
 * A lead that goes over follows `3u^2 - 2u^3` between its two moments, which is a cubic.
 * So its part inside the phase is written exactly. A relation in which nobody leads gives
 * no part of a place.
 *
 * @todo Write a stated curve of a share, whose keys name moments.
 */
export function writeLead(
  { seconds }: IAutoMovieResolvedSchedule,
  share: IRelationShare | null,
  phase: IAutoMovieMotionInterval,
): IAutoMovieStagedCurve | null {
  if (share === null || typeof share === "number") return holdValue("scalar", [share ?? 0], phase);
  if ("keys" in share) return null;
  const start: number = seconds[share.from]!;
  const coefficients: Float64Array = new Float64Array(4);
  AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 0, seconds[share.to]! - start, share.rises ? 0 : 1, 0, share.rises ? 1 : 0, 0);
  if (start < phase.start) AutoMovieGeometryCubicPieceOperations.restartCubicPiece(coefficients, 0, coefficients, 0, phase.start - start);
  return { kind: "scalar", width: 1, times: Float64Array.of(phase.start, phase.end), coefficients };
}
