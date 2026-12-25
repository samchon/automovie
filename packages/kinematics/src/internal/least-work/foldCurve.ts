import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** Two numbers of a piece are one when they differ by less than this share of its greatest size. */
const CLOSENESS: number = AutoMovieGeometryMath.pow(2, -40);

/**
 * Take away the knots at which nothing changes, or give the value of a curve that never
 * moves.
 *
 * Two pieces are one when value, rate, second and third derivative agree at the knot
 * between them within the rounding of a sum. Every piece is compared with the first one
 * that it continues, so no error adds up. A stand at either end goes too, because a curve
 * keeps the value of its end anyway.
 */
export function foldCurve(
  curve: IAutoMovieStagedCurve,
): IAutoMovieStagedCurve | Float64Array {
  const { width, times, coefficients } = curve;
  const stride: number = 4 * width;
  const last: number = times.length - 1;
  // Numbers of the pieces that begin something new.
  const kept: number[] = [0];
  for (let piece: number = 1; piece < last; ++piece)
    if (!continues(curve, kept.at(-1)!, piece)) kept.push(piece);

  const stands = (piece: number, end: number): boolean => {
    const seconds: number = end - times[piece]!;
    const size: number = pieceSize(
      coefficients,
      stride * piece,
      stride,
      seconds,
    );
    for (let at: number = stride * piece; at < stride * (piece + 1); at += 4)
      if (
        terms(coefficients, at, seconds).slice(1).some((
        term: number,
      ): boolean => Math.abs(term) > CLOSENESS * size)
      )
        return false;
    return true;
  };
  const endOf = (index: number): number => (index + 1 < kept.length
    ? times[kept[index + 1]!]!
    : times[last]!);
  const meets = (index: number): boolean => {
    // Whether the piece ends with the value with which the next one begins.
    const [piece, next]: readonly [number, number] = [
      kept[index]!,
      kept[index + 1]!,
    ];
    const seconds: number = times[next]! - times[piece]!;
    const size: number = pieceSize(
      coefficients,
      stride * piece,
      stride,
      seconds,
    );
    for (let c: number = 0; c < stride; c += 4) {
      const end: number = AutoMovieGeometryCubicPieceOperations.cubicValue(
        coefficients,
        stride * piece + c,
        seconds,
      );
      if (Math.abs(end - coefficients[stride * next + c]!) > CLOSENESS * size)
        return false;
    }
    return true;
  };

  let begin: number = 0;
  let end: number = kept.length - 1;
  while (begin < end && stands(kept[begin]!, endOf(begin)) && meets(begin))
    ++begin;
  while (end > begin && stands(kept[end]!, endOf(end)) && meets(end - 1)) --end;
  const pieces: number[] = kept.slice(begin, end + 1);
  if (pieces.length === 1 && stands(pieces[0]!, endOf(begin)))
    return Float64Array.from({ length: width }, (
      _: unknown,
      c: number,
    ): number => coefficients[stride * pieces[0]! + 4 * c]!);
  return {
    kind: curve.kind,
    width,
    times: Float64Array.from([
      ...pieces.map((piece: number): number => times[piece]!),
      endOf(end),
    ]),
    coefficients: Float64Array.from(
      pieces.flatMap((piece: number): number[] =>
        Array.from(coefficients.subarray(stride * piece, stride * (piece + 1))),
      ),
    ),
  };
}

/** What each order adds at the end of a piece, so that all are lengths of one kind. */
function terms(
  coefficients: Float64Array,
  offset: number,
  seconds: number,
): number[] {
  return [
    coefficients[offset]!,
    coefficients[offset + 1]! * seconds,
    coefficients[offset + 2]! * seconds * seconds,
    coefficients[offset + 3]! * seconds * seconds * seconds,
  ];
}

function pieceSize(
  coefficients: Float64Array,
  offset: number,
  stride: number,
  seconds: number,
): number {
  let size: number = 0;
  for (let at: number = offset; at < offset + stride; at += 4)
    size = Math.max(size, ...terms(coefficients, at, seconds).map(Math.abs));
  return size;
}

function continues(
  { width, times, coefficients }: IAutoMovieStagedCurve,
  from: number,
  piece: number,
): boolean {
  const stride: number = 4 * width;
  const before: number = times[piece]! - times[from]!;
  const seconds: number = times[piece + 1]! - times[piece]!;
  const size: number = pieceSize(coefficients, stride * piece, stride, seconds);
  const moved: Float64Array = new Float64Array(4);
  for (let c: number = 0; c < stride; c += 4) {
    AutoMovieGeometryCubicPieceOperations.restartCubicPiece(
      moved,
      0,
      coefficients,
      stride * from + c,
      before,
    );
    const here: number[] = terms(coefficients, stride * piece + c, seconds);
    const there: number[] = terms(moved, 0, seconds);
    if (
      here.some((term: number, order: number): boolean => Math.abs(term - there[order]!) > CLOSENESS * size)
    )
      return false;
  }
  return true;
}
