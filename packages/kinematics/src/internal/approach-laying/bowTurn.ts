import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieWorkObserver } from "@automovie/interface";

import { isOneSecond } from "../curve-writing/isOneSecond";
import type { ICurveTerm } from "./ICurveTerm";
import { sumTerms } from "./sumTerms";

/**
 * What the straight way of the four numbers of an attitude lacks to an even turn, as two
 * movements that are 0 at both targets.
 *
 * With the part `x` of the way that is done and the angle `A` between both quaternions the
 * even turn is `sin((1 - x) A) / sin A` of the one and `sin(x A) / sin A` of the other, and
 * the straight way has `1 - x` and `x`. Each difference is read at the bends of the terms and at
 * even seconds between them, and joined without a jump of the acceleration.
 *
 * Its rate is 0 at both ends, so both targets keep theirs. Between targets that are met at rest it
 * stays within `tolerance`. One that is passed in motion keeps its rate instead, so the turn next to
 * it is off by up to a quarter of a piece times the rate that is lacking there. Both movements lie in
 * the plane of the two attitudes, so that changes when the turn gets somewhere and not its way.
 *
 * @param terms Everything that moves the attitude so far.
 * @param from The attitude at the first second, of unit length.
 * @param to That at the last one.
 * @param tolerance Quaternion norm tolerance on S^3 (half the stated 3D angle tolerance in radians), above 0.
 * @param work Charged the terms of each span before it is read, and of each piece before the pieces are made.
 *
 * @reference C. A. Hall and W. W. Meyer, "Optimal Error Bounds for Cubic Spline Interpolation",
 *   Journal of Approximation Theory 16(2):105–122 (1976): `(5 / 384) h^4 ||g''''||_inf` for
 *   a complete cubic spline whose longest piece is `h`. Departure: `g` bends where a term does. A bend of
 *   its third derivative at a knot belongs to the spline itself and adds no error.
 */
export function bowTurn(
  terms: readonly ICurveTerm[],
  begin: number,
  end: number,
  from: Float64Array,
  to: Float64Array,
  tolerance: number,
  work?: IAutoMovieWorkObserver,
): readonly ICurveTerm[] {
  const way: Float64Array = to.map((value, c) => value - from[c]!);
  const square: number = way.reduce((sum, value) => sum + value * value, 0);
  const cosine: number = from.reduce(
    (sum, value, c) => sum + value * to[c]!,
    0,
  );
  const base: Float64Array = sumTerms(
    terms,
    from.length,
    begin,
    "right",
  ).values;
  const partOf = (values: Float64Array): number =>
    values.reduce((sum, value, c) => sum + value * way[c]!, 0) / square;
  const spans: readonly ISpan[] = listSpans(terms, begin, end, partOf, partOf(base), work);
  const longest: number = longestPiece(spans, cosine, tolerance);
  const seconds: number[] = [begin];
  for (const { start, stop } of spans) {
    const count: number = Math.max(1, Math.ceil((stop - start) / longest));
    work?.debit("operations", count * (1 + terms.length));
    for (let index: number = 1; index < count; ++index)
      seconds.push(start + (index * (stop - start)) / count);
    seconds.push(stop);
  }
  const times: Float64Array = Float64Array.from(seconds);
  const pieces: number = times.length - 1;
  const sine: number = Math.sqrt(Math.max(0, 1 - cosine * cosine));
  const angle: number = AutoMovieGeometryMath.atan2(sine, cosine);
  const done: readonly number[] = seconds.map((second, index) => {
    if (index === 0 || index === pieces) return index / pieces;
    const { values } = sumTerms(terms, from.length, second, "right");
    return partOf(values.map((value, c) => value - base[c]!));
  });

  // Equal accelerations on both sides of each inner second. `before` is the weight of the rate before it.
  const lengthOf = (piece: number): number => times[piece + 1]! - times[piece]!;
  const before: Float64Array = new Float64Array(pieces);
  const pivots: Float64Array = new Float64Array(pieces);
  for (let row: number = 1; row < pieces; ++row) {
    before[row] = lengthOf(row) / (lengthOf(row - 1) + lengthOf(row));
    pivots[row] = 2 - (row === 1 ? 0 : (before[row]! * (1 - before[row - 1]!)) / pivots[row - 1]!);
  }
  return ([[(x) => 1 - x, from], [(x) => x, to]] as readonly (readonly [(
    x: number,
  ) => number, Float64Array])[]).map((
    [part, sizes],
  ) => {
    const values: readonly number[] = done.map((x, index) => (index === 0 || index === pieces ? 0 : AutoMovieGeometryMath.sin(part(x) * angle) / sine - part(x)));
    const slopeOf = (piece: number): number => (values[piece + 1]! - values[piece]!) / lengthOf(piece);
    const rates: Float64Array = new Float64Array(pieces + 1);
    for (let row: number = 1; row < pieces; ++row) {
      const share: number = before[row]!;
      rates[row] = (3 * (share * slopeOf(row - 1) + (1 - share) * slopeOf(row)) - share * rates[row - 1]!) / pivots[row]!;
    }
    for (let row: number = pieces - 1; row > 0; --row)
      rates[row] = rates[row]! - ((1 - before[row]!) * rates[row + 1]!) / pivots[row]!;
    const coefficients: Float64Array = new Float64Array(4 * pieces);
    for (let piece: number = 0; piece < pieces; ++piece)
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
        coefficients, 4 * piece, lengthOf(piece), values[piece]!, rates[piece]!, values[piece + 1]!, rates[piece + 1]!,
      );
    return { times, coefficients, sizes };
  });
}

/** Seconds between two neighbouring bends, in which the part of the way that is done is one cubic. */
interface ISpan {
  readonly start: number;
  readonly stop: number;

  /** Coefficients of that part, lowest order first, in seconds since `start`. */
  readonly cubic: Float64Array;
}

/** Cut the seconds at each bend of a term that moves along the way. */
function listSpans(
  terms: readonly ICurveTerm[],
  begin: number,
  end: number,
  partOf: (values: Float64Array) => number,
  first: number,
  work: IAutoMovieWorkObserver | undefined,
): readonly ISpan[] {
  const moving = terms.map(({ times, coefficients, sizes }) => ({ times, coefficients, weight: partOf(sizes) }))
    .filter(({ weight }) => weight !== 0);
  const bends: number[] = [begin];
  for (const second of moving.flatMap(({ times }) => [...times]).sort((a, b) => a - b))
    if (second > begin && second < end && !isOneSecond(second, bends.at(-1)!) && !isOneSecond(second, end))
      bends.push(second);
  bends.push(end);
  const { cubicValue, locateCurvePiece, restartCubicPiece } = AutoMovieGeometryCubicPieceOperations;
  const own: Float64Array = new Float64Array(4);
  return bends.slice(1).map((stop, index): ISpan => {
    const start: number = bends[index]!;
    const half: number = (stop - start) / 2;
    work?.debit("operations", moving.length);
    const cubic: Float64Array = Float64Array.of(-first, 0, 0, 0);
    for (const { times, coefficients, weight } of moving) {
      // A bend can miss the second that it names by rounding. The middle lies in the right piece.
      const { piece, seconds, outside } = locateCurvePiece(times, start + half, "right");
      if (outside) {
        cubic[0] = cubic[0]! + weight * cubicValue(coefficients, 4 * piece, seconds);
        continue;
      }
      restartCubicPiece(own, 0, coefficients, 4 * piece, seconds - half);
      for (let order: number = 0; order < 4; ++order)
        cubic[order] = cubic[order]! + weight * own[order]!;
    }
    return { start, stop, cubic };
  });
}

/**
 * Seconds of the longest piece with which both movements stay within `tolerance`.
 *
 * `f(s) = sin(s A) / sin A - s` has `|f''| <= S A²`, `|f'''| <= A³ / sin A` and `|f''''| <= S A⁴`, where
 * `S` is the lesser of `1 / sin A` and the greatest of 1, `|s|` and `|1 - s|`. It is 0 at 0 and 1, so its
 * rate is 0 between them and at most `S A²` times that greatest one. In a span `x` is one cubic, so
 * the chain rule gives
 *
 * `|g''''| <= S A⁴ x'⁴ + 6 A³ / sin A x'² |x''| + S A² (4 |x' x'''| + 3 x''²)`.
 *
 * Where `x''` jumps by `J`, `g''` jumps by `f' J`. That changes the equation of the rate at this knot by at
 * most `h |f' J| / 4`, no rate by more than that, and the value by at most a quarter of `h` times it.
 * So the longest piece solves `5 / 384 M h⁴ + 1 / 16 K h² = tolerance` with the greatest `M` and
 * `K` of both movements together.
 */
function longestPiece(
  spans: readonly ISpan[],
  cosine: number,
  tolerance: number,
): number {
  const sine: number = Math.sqrt(Math.max(0, 1 - cosine * cosine));
  const angle: number = AutoMovieGeometryMath.atan2(sine, cosine);
  const a2: number = angle * angle;
  const third: number = (a2 * angle) / sine;
  let fourth: number = 0;
  let jump: number = 0;
  let last: { readonly rate: number; readonly bend: number } | undefined;
  for (const { start, stop, cubic } of spans) {
    const seconds: number = stop - start;
    const a: number = cubic[0]!;
    const b: number = cubic[1]!;
    const c: number = cubic[2]!;
    const d: number = cubic[3]!;
    const bend: number = c + 3 * d * seconds;
    const rate: number = b + seconds * (c + bend);
    // A cubic stays between the least and the greatest of its four Bezier points.
    const reach: number = Math.max(...[
      a,
      a + (seconds * b) / 3,
      a + (seconds * (2 * b + seconds * c)) / 3,
      a + seconds * (b + seconds * (c + seconds * d)),
    ].map(reachOf));
    const size: number = Math.min(1 / sine, reach);
    const x1: number = Math.max(Math.abs(b), Math.abs(rate), c * bend < 0 ? Math.abs(b - (c * c) / (3 * d)) : 0);
    const x2: number = 2 * Math.max(Math.abs(c), Math.abs(bend));
    const x3: number = 6 * Math.abs(d);
    const square: number = x1 * x1;
    fourth = Math.max(
      fourth,
      2 * (size * a2 * a2 * square * square + 6 * third * square * x2 + size * a2 * (4 * x1 * x3 + 3 * x2 * x2)),
    );
    if (last) {
      const far: number = reachOf(a);
      jump = Math.max(jump, 2 * a2 * Math.min(1 / sine, far) * far * 2 * Math.abs(c - last.bend));
    }
    last = { rate, bend };
  }
  const linear: number = jump / 16;
  const whole: number = spans.at(-1)!.stop - spans[0]!.start;
  const longest: number = Math.min(
    whole,
    Math.sqrt((2 * tolerance) / (linear + Math.sqrt(linear * linear + (5 / 96) * fourth * tolerance))),
  );
  // Both movements together lack `A (1 - cos A) / sin A` times the rate at an end. Shorter pieces there
  // bring the turn nearer and its acceleration higher, so they get no shorter than those of a step.
  const lacking: number = ((angle * (1 - cosine)) / sine) * Math.max(Math.abs(spans[0]!.cubic[1]!), Math.abs(last!.rate));
  return longest * lacking <= 4 * tolerance
    ? longest
    : Math.min(longest, whole / stepPieces(a2, third, tolerance));
}

/** The greatest of 1 and of the sizes of a part and of what is left of the way. */
function reachOf(part: number): number {
  return Math.max(1, Math.abs(part), Math.abs(1 - part));
}

/**
 * Equal pieces for one eased step over all the seconds, by the same bound.
 *
 * Over it (`peak` in `[1/3, 2/3]`) `|x'| <= 2.25`, `|x''| <= 11` and `|x'''| <= 76`, so the sum of the fourth
 * derivatives of both movements is at most `2 (26 A⁴ + 334 A³ / sin A + 1047 A²)`.
 */
function stepPieces(a2: number, third: number, tolerance: number): number {
  const fourth: number = 2 * (26 * a2 * a2 + 334 * third + 1047 * a2);
  return Math.max(2, Math.ceil(Math.sqrt(Math.sqrt(((5 / 384) * fourth) / tolerance))));
}
