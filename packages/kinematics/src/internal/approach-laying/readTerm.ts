import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { AutoMovieCompilerSide } from "@automovie/interface";

/** Value and rate of a curve of cubic pieces at a second as seen from one side. */
export function readTerm(
  { times, coefficients }: { readonly times: Float64Array; readonly coefficients: Float64Array },
  second: number,
  side: AutoMovieCompilerSide,
): readonly [value: number, rate: number] {
  const { piece, seconds, outside } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
    times,
    second,
    side,
  );
  return [
    AutoMovieGeometryCubicPieceOperations.cubicValue(
      coefficients,
      4 * piece,
      seconds,
    ),
    outside
      ? 0
      : AutoMovieGeometryCubicPieceOperations.cubicRate(
          coefficients,
          4 * piece,
          seconds,
        ),
  ];
}
