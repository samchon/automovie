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
 * @param terms Everything that moves the attitude so far.
 * @param from The attitude at the first second, of unit length.
 * @param to That at the last one.
 */
export function bowTurn(
  terms: readonly ICurveTerm[],
  begin: number,
  end: number,
  from: Float64Array,
  to: Float64Array,
): readonly ICurveTerm[] {
  const way: Float64Array = to.map((value, c) => value - from[c]!);
  const square: number = way.reduce((sum, value) => sum + value * value, 0);
  const cosine: number = from.reduce(
    (sum, value, c) => sum + value * to[c]!,
    0,
  );
  const sine: number = Math.sqrt(Math.max(0, 1 - cosine * cosine));
  const angle: number = AutoMovieGeometryMath.atan2(sine, cosine);
  const step: number = (end - begin) / PIECES;
  const times: Float64Array = Float64Array.from(
    { length: PIECES + 1 },
    (_, index) => (index === PIECES ? end : begin + index * step),
  );
  const base: Float64Array = sumTerms(
    terms,
    from.length,
    begin,
    "right",
  ).values;
  const done: readonly number[] = Array.from(times, (second, index) => {
    if (index === 0 || index === PIECES) return index / PIECES;
    const { values } = sumTerms(terms, from.length, second, "right");
    return values.reduce((sum, value, c) => sum + (value - base[c]!) * way[c]!, 0) / square;
  });
  return ([[(x) => 1 - x, from], [(x) => x, to]] as readonly (readonly [(
    x: number,
  ) => number, Float64Array])[]).map((
    [part, sizes],
  ) => {
    const values: readonly number[] = done.map((x, index) => (index === 0 || index === PIECES ? 0 : AutoMovieGeometryMath.sin(part(x) * angle) / sine - part(x)));
    // Equal accelerations on both sides of each inner second.
    const rates: Float64Array = new Float64Array(PIECES + 1);
    for (let row: number = 1; row < PIECES; ++row)
      rates[row] = ((3 * (values[row + 1]! - values[row - 1]!)) / step - rates[row - 1]!) / PIVOTS[row]!;
    for (let row: number = PIECES - 1; row > 0; --row)
      rates[row] = rates[row]! - rates[row + 1]! / PIVOTS[row]!;
    const coefficients: Float64Array = new Float64Array(4 * PIECES);
    for (let piece: number = 0; piece < PIECES; ++piece)
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
        coefficients, 4 * piece, times[piece + 1]! - times[piece]!, values[piece]!, rates[piece]!, values[piece + 1]!, rates[piece + 1]!,
      );
    return { times, coefficients, sizes };
  });
}

/**
 * Pieces of the bow between two targets. Its error falls with their fourth power and is some
 * hundredths of a degree here for half a turn.
 */
const PIECES: number = 12;

/**
 * Pivots of the rows of a cubic with equal pieces, which have 4 on the diagonal and 1 beside it.
 * Entry `i` belongs to the inner second `i`.
 */
const PIVOTS: readonly number[] = Array.from({ length: PIECES }).reduce<readonly number[]>(
  (found) => [...found, 4 - 1 / found.at(-1)!],
  [Infinity],
);
