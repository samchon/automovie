import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { joinKnots } from "./joinKnots";
import { scalarPieces } from "./scalarPieces";

/**
 * Add curves of one number up. Outside its own seconds a curve adds nothing.
 *
 * Between two knots of the union every curve is one cubic, so the sum is exact. The numbers of
 * each power are added in rising order, so the order of the curves changes no bit.
 *
 * @param stated Seconds that keep every bit when another knot lies on them.
 */
export function sumPieces(
  curves: readonly IAutoMovieStagedCurve[],
  stated: Iterable<number>,
): IAutoMovieStagedCurve {
  const times: readonly number[] = joinKnots(
    curves.map((curve) => curve.times),
    stated,
  );
  const sums: Float64Array = new Float64Array(4 * (times.length - 1));
  const at: number[] = curves.map((): number => 0);
  const cubic: Float64Array = new Float64Array(4);
  const powers: readonly number[][] = [[], [], [], []];
  for (let piece: number = 0; piece < times.length - 1; ++piece) {
    const middle: number = (times[piece]! + times[piece + 1]!) / 2;
    for (const row of powers) row.length = 0;
    for (const [index, { times: own, coefficients }] of curves.entries()) {
      if (middle < own[0]! || middle > own[own.length - 1]!) continue;
      while (at[index]! < own.length - 2 && own[at[index]! +
        1]! <= middle)
        ++at[index]!;
      AutoMovieGeometryCubicPieceOperations.restartCubicPiece(
        cubic,
        0,
        coefficients,
        4 * at[index]!,
        times[piece]! - own[at[index]!]!,
      );
      powers.forEach((row, power) => row.push(cubic[power]!));
    }
    powers.forEach((row, power) => {
      sums[4 * piece + power] = row.sort((a, b) => a - b).reduce((sum, one) => sum + one, 0);
    });
  }
  return scalarPieces(times, sums);
}
