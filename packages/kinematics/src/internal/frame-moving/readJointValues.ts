import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

const { cubicRate, cubicValue, locateCurvePiece, readStagedCurve } =
  AutoMovieGeometryCubicPieceOperations;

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
  const left = side === "left";
  let hint: number | undefined;
  let searching = true;
  let missed = false;
  for (const coordinate of only) {
    const curve: IAutoMovieStagedCurve | null | undefined = pieces.coordinates[coordinate];
    if (!curve) continue;
    if (
      searching && curve.width === 1 && curve.kind === "scalar" &&
      curve.repeats === undefined && curve.times.length > 2
    ) {
      const { times, coefficients } = curve;
      let seconds: number | undefined;
      if (hint !== undefined && hint + 1 < times.length) {
        // Only the index is shared. Each clock supplies its own two knots.
        const start = times[hint]! + 0;
        const end = times[hint + 1]! + 0;
        if (left ? start < second && second <= end : start <= second && second < end) {
          seconds = Math.max(0, second - start);
          missed = false;
        }
      }
      // A new group can start at a different piece. Use its required
      // lookup as the next hint, but stop after two consecutive misses.
      if (seconds === undefined && !missed) {
        missed = hint !== undefined;
        const spot = locateCurvePiece(times, second, side);
        if (spot.outside) {
          searching = false;
          const terminal = spot.seconds > 0 ? curve.terminal : undefined;
          values[coordinate] =
            (terminal ? terminal[0]! : cubicValue(coefficients, 4 * spot.piece, spot.seconds)) + 0;
          if (rates !== null) rates[coordinate] = 0;
          continue;
        }
        hint = spot.piece;
        seconds = spot.seconds;
      }
      if (seconds !== undefined && hint !== undefined) {
        const offset = 4 * hint;
        values[coordinate] = cubicValue(coefficients, offset, seconds) + 0;
        if (rates !== null) rates[coordinate] = cubicRate(coefficients, offset, seconds);
        continue;
      }
      searching = false;
    }
    readStagedCurve(curve, second, side, values, rates, coordinate);
  }
  return values;
}
