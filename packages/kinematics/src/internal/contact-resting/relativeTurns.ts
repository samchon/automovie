import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { findPieces } from "../pose-joining/findPieces";

/**
 * Times at which the relative displacement of two roots along a contact
 * normal reverses between consecutive reader cuts, latest first.
 *
 * A common translation cancels before finding the roots. These are probes:
 * only an actual gap reading can show that the surfaces separated. Held roots
 * have no common world polynomial and keep their ordinary reader cuts.
 */
export function relativeTurns(
  pieces: readonly IAutoMovieResolvedPieces[],
  a: number,
  b: number,
  start: number,
  end: number,
  normal: IAutoMovieVector3,
): readonly number[] {
  if (start >= end) return [];
  const first = findPieces(pieces, a, start, "right");
  const last = findPieces(pieces, b, start, "right");
  if (
    first?.holder !== -1 ||
    last?.holder !== -1 ||
    !first.place ||
    !last.place
  )
    return [];
  const difference = new Float64Array(4);
  const local = new Float64Array(4);
  const { x, y, z } = normal;
  const axes = [x, y, z];
  for (const [index, curve] of [first.place, last.place].entries()) {
    const { times, repeats, coefficients } = curve;
    const spot = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, start, "right", repeats?.count);
    if (spot.outside) continue;
    for (let axis = 0; axis < 3; ++axis) {
      const weight = index === 0 ? -axes[axis]! : axes[axis]!;
      if (weight === 0) continue;
      AutoMovieGeometryCubicPieceOperations.restartCubicPiece(
        local,
        0,
        coefficients,
        4 * (3 * spot.piece + axis),
        spot.seconds,
      );
      for (let i = 1; i < 4; ++i)
        difference[i] = difference[i]! + weight * local[i]!;
    }
  }
  return AutoMovieGeometryCubicPieceOperations.cubicTurns(difference, 0, 0, end - start)
    .map((offset) => start + offset)
    .filter((at) => start < at && at < end)
    .reverse();
}
