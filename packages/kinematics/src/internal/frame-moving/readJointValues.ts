import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/**
 * Read joint values in the body's own coordinates, independently of what carries it.
 *
 * @param rates Takes the corresponding rates when the caller also needs them.
 * @param only Coordinates that are asked. The others stay at `still`. Absent, all are.
 */
export function readJointValues(
  pieces: IAutoMovieResolvedPieces,
  second: number,
  side: AutoMovieCompilerSide,
  rates: Float64Array | null = null,
  only: Iterable<number> = pieces.coordinates.keys(),
): Float64Array {
  const values: Float64Array = pieces.still.slice();
  for (const coordinate of only) {
    const curve: IAutoMovieStagedCurve | null | undefined = pieces.coordinates[coordinate];
    if (curve)
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, values, rates, coordinate);
  }
  return values;
}
