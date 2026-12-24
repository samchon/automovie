import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedLoose } from "@automovie/interface";

/**
 * Write the cubics that one point of a block follows from a step to the next, four
 * coefficients for each of x, y and z in seconds since that step. A block of one step keeps
 * its places.
 */
export function writeLoosePiece(
  { step, points, places, speeds }: IAutoMovieStagedLoose,
  at: number,
  point: number,
  out: Float64Array,
): void {
  const from: number = 3 * (points * at + point);
  const to: number = from + 3 * points;
  for (let axis: number = 0; axis < 3; ++axis) {
    if (to < places.length)
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
        out, 4 * axis, step, places[from + axis]!, speeds[from + axis]!, places[to + axis]!, speeds[to + axis]!,
      );
    else out.set([places[from + axis]!, 0, 0, 0], 4 * axis);
  }
}
