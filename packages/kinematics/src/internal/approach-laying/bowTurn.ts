import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import type { ICurveTerm } from "./ICurveTerm";
import { sumTerms } from "./sumTerms";

/**
 * What the straight way of the four numbers of an attitude lacks to an even turn, as two
 * movements that are 0 at both targets.
 *
 * With the part `x` of the way that is done and the angle `A` between both quaternions the
 * even turn is `sin((1 - x) A) / sin A` of the one and `sin(x A) / sin A` of the other, and
 * the straight way has `1 - x` and `x`. Each difference is read at even seconds and joined
 * without a jump of the acceleration. Its rate is 0 at both ends, so both targets keep
 * theirs.
 *
 * Piece count is derived from the clamped cubic spline fourth-order error bound for the
 * angle `A` and the stated quaternion tolerance `tolerance`.
 *
 * @param terms Everything that moves the attitude so far.
 * @param from The attitude at the first second, of unit length.
 * @param to That at the last one.
 * @param tolerance Quaternion norm tolerance on S^3 (half the stated 3D angle tolerance in radians).
 *
 * @reference C. A. Hall and W. W. Meyer, "Optimal Error Bounds for Cubic Spline Interpolation",
 *   Journal of Approximation Theory 16(2):105–122 (1976): `(5 / 384) h^4 ||g''''||_inf` for
 *   a complete cubic spline on uniform knots.
 */
export function bowTurn(
  terms: readonly ICurveTerm[],
  begin: number,
  end: number,
  from: Float64Array,
  to: Float64Array,
  tolerance: number,
): readonly ICurveTerm[] {
  const way: Float64Array = to.map((value, c) => value - from[c]!);
  const square: number = way.reduce((sum, value) => sum + value * value, 0);
  const cosine: number = from.reduce(
    (sum, value, c) => sum + value * to[c]!,
    0,
  );
  const sine: number = Math.sqrt(Math.max(0, 1 - cosine * cosine));
  const angle: number = AutoMovieGeometryMath.atan2(sine, cosine);
  const pieces: number = pieceCount(angle, sine, tolerance);
  const pivots: Float64Array = new Float64Array(pieces);
  pivots[0] = Infinity;
  for (let row: number = 1; row < pieces; ++row)
    pivots[row] = 4 - 1 / pivots[row - 1]!;
  const step: number = (end - begin) / pieces;
  const times: Float64Array = Float64Array.from(
    { length: pieces + 1 },
    (_, index) => (index === pieces ? end : begin + index * step),
  );
  const base: Float64Array = sumTerms(
    terms,
    from.length,
    begin,
    "right",
  ).values;
  const done: readonly number[] = Array.from(times, (second, index) => {
    if (index === 0 || index === pieces) return index / pieces;
    const { values } = sumTerms(terms, from.length, second, "right");
    return values.reduce((sum, value, c) => sum + (value - base[c]!) * way[c]!, 0) / square;
  });
  return ([[(x) => 1 - x, from], [(x) => x, to]] as readonly (readonly [(
    x: number,
  ) => number, Float64Array])[]).map((
    [part, sizes],
  ) => {
    const values: readonly number[] = done.map((x, index) => (index === 0 || index === pieces ? 0 : AutoMovieGeometryMath.sin(part(x) * angle) / sine - part(x)));
    // Equal accelerations on both sides of each inner second.
    const rates: Float64Array = new Float64Array(pieces + 1);
    for (let row: number = 1; row < pieces; ++row)
      rates[row] = ((3 * (values[row + 1]! - values[row - 1]!)) / step - rates[row - 1]!) / pivots[row]!;
    for (let row: number = pieces - 1; row > 0; --row)
      rates[row] = rates[row]! - rates[row + 1]! / pivots[row]!;
    const coefficients: Float64Array = new Float64Array(4 * pieces);
    for (let piece: number = 0; piece < pieces; ++piece)
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
        coefficients, 4 * piece, times[piece + 1]! - times[piece]!, values[piece]!, rates[piece]!, values[piece + 1]!, rates[piece + 1]!,
      );
    return { times, coefficients, sizes };
  });
}

/**
 * Equal spline pieces needed so the clamped cubic bow stays within `tolerance` on S^3.
 *
 * For `f(s) = sin(s A) / sin(A) - s`, `|f''| <= A²`, `|f'''| <= A³ / sin(A)`, and `|f''''| <= A⁴`.
 * Over an eased step (`peak` in `[1/3, 2/3]`, `|x'| <= 2.25`, `|x''| <= 11`, `|x'''| <= 76`),
 * Faà di Bruno bounds the sum of the fourth derivatives of both terms by
 * `2 (26 A⁴ + 334 A³ / sin(A) + 1047 A²)`, giving single-piece bound `(10 / 384) M_4`.
 */
function pieceCount(angle: number, sine: number, tolerance: number): number {
  const a2: number = angle * angle;
  const m4: number = 26 * a2 * a2 + (334 * a2 * angle) / sine + 1047 * a2;
  const error1: number = (10 / 384) * m4;
  if (!(error1 > tolerance)) return 2;
  return Math.max(2, Math.ceil(Math.sqrt(Math.sqrt(error1 / tolerance))));
}
