import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

/** The same cubic with its time counted from a later second. */
export function restartCubic(
  curve: Float64Array,
  second: number,
): Float64Array {
  const later: Float64Array = new Float64Array(4);
  AutoMovieGeometryCubicPieceOperations.restartCubicPiece(
    later,
    0,
    curve,
    0,
    second,
  );
  return later;
}
