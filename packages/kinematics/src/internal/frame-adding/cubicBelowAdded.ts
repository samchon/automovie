import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/**
 * Give the cubic of a coordinate without its additions, from a second on as seen from one side.
 *
 * An addition acts only over its own time. A folded base holds its outer values.
 *
 * @param played The curve with the additions, or `null` for a coordinate that stands at 0.
 */
export function cubicBelowAdded(
  played: IAutoMovieStagedCurve | null,
  added: readonly IAutoMovieStagedCurve[],
  second: number,
  side: AutoMovieCompilerSide,
  holdPlayed = false,
): Float64Array {
  const difference: Float64Array = new Float64Array(4);
  const add = (
    { times, coefficients, repeats, terminal }: IAutoMovieStagedCurve,
    sign: 1 | -1,
  ): void => {
    const spot = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
      times,
      second,
      side,
      repeats?.count ?? 1,
    );
    if (spot.outside) {
      if (holdPlayed && sign === 1) {
        const value = spot.seconds > 0 && terminal ? terminal[0]!
          : AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, 4 * spot.piece, spot.seconds);
        difference[0] = value + spot.pass * (repeats?.rise[0] ?? 0);
      }
      return;
    }
    const cubic: Float64Array = new Float64Array(4);
    AutoMovieGeometryCubicPieceOperations.restartCubicPiece(
      cubic,
      0,
      coefficients,
      4 * spot.piece,
      spot.seconds,
    );
    if (repeats) cubic[0]! += spot.pass * repeats.rise[0]!;
    for (let power: number = 0; power < 4; ++power)
      difference[power]! += sign * cubic[power]!;
  };
  if (played !== null) add(played, 1);
  for (const curve of added) add(curve, -1);
  return difference;
}
