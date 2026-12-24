import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { IWayPart } from "./IWayPart";

/** The components of a stretch of a curve at a parameter. */
export function readPart(
  { times, coefficients }: IWayPart,
  width: number,
  at: number,
): readonly number[] {
  const { piece, seconds } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
    Float64Array.from(times),
    at,
    "right",
  );
  const cubics: Float64Array = Float64Array.from(
    coefficients.slice(4 * width * piece, 4 * width * (piece + 1)),
  );
  return Array.from({ length: width }, (_, c) =>
    AutoMovieGeometryCubicPieceOperations.cubicValue(cubics, 4 * c, seconds),
  );
}
