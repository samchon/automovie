import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";

/** The numbers at `at` seconds behind one row on the cubics that lead to the next one. */
export function joinClipNumbers(
  from: Float64Array,
  fromRate: Float64Array,
  to: Float64Array,
  toRate: Float64Array,
  seconds: number,
  at: number,
): Float64Array {
  const piece: Float64Array = new Float64Array(4);
  return from.map((value, index) => {
    Cubic.writeCubicPiece(
      piece,
      0,
      seconds,
      value,
      fromRate[index]!,
      to[index]!,
      toRate[index]!,
    );
    return Cubic.cubicValue(piece, 0, at);
  });
}
