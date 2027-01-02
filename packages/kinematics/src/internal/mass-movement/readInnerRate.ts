import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Read the moment that the parts of the bodies ask for by turning against each other, in the world. */
export function readInnerRate(
  inner: IAutoMovieStagedCurve | null,
  second: number,
  side: AutoMovieCompilerSide,
): IAutoMovieVector3 {
  if (!inner) return { x: 0, y: 0, z: 0 };
  // The fitted turning curve needs only the three derivatives, in world axes.
  if (
    inner.width === 3 && inner.kind === "place" &&
    !("repeats" in inner) && !("terminal" in inner)
  ) {
    const { times, coefficients } = inner;
    if (
      ArrayBuffer.isView(times) && times instanceof Float64Array &&
      ArrayBuffer.isView(coefficients) && coefficients instanceof Float64Array &&
      times.length >= 2 && coefficients.length === 12 * (times.length - 1)
    ) {
      const { locateCurvePiece, cubicRate } = AutoMovieGeometryCubicPieceOperations;
      const { piece, seconds, outside } = locateCurvePiece(times, second, side);
      if (outside) return { x: 0, y: 0, z: 0 };
      const offset = 12 * piece;
      return {
        x: cubicRate(coefficients, offset, seconds),
        y: cubicRate(coefficients, offset + 4, seconds),
        z: cubicRate(coefficients, offset + 8, seconds),
      };
    }
  }
  const rates: Float64Array = new Float64Array(3);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(inner, second, side, new Float64Array(3), rates);
  return { x: rates[0]!, y: rates[1]!, z: rates[2]! };
}
