import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieResolvedPieces } from "@automovie/interface";

/**
 * Read joint values in the body's own coordinates, independently of what carries it.
 *
 * @param rates Takes the corresponding rates when the caller also needs them.
 */
export function readJointValues(
  pieces: IAutoMovieResolvedPieces,
  second: number,
  side: AutoMovieCompilerSide,
  rates: Float64Array | null = null,
): Float64Array {
  const values: Float64Array = pieces.still.slice();
  pieces.coordinates.forEach((curve, coordinate): void => {
    if (curve !== null)
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, values, rates, coordinate);
  });
  return values;
}
