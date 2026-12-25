import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { rootsBetween } from "./rootsBetween";

/**
 * Find the stretches on which a way runs nearly along `+Y`.
 *
 * On a piece the squares of the level and of the whole speed are polynomials of the fourth
 * degree, so the borders are the roots of one of them.
 *
 * @param first First piece.
 * @param last Last piece.
 * @param least Least sine of the angle between the way and `+Y` that is not steep.
 */
export function findSteep(
  way: IAutoMovieStagedCurve,
  first: number,
  last: number,
  least: number,
): readonly (readonly [from: number, to: number])[] {
  const stretches: (readonly [number, number])[] = [];
  for (let piece: number = first; piece <= last; ++piece) {
    const begin: number = way.times[piece]!;
    const length: number = way.times[piece + 1]! - begin;
    /** Level speed squared less its least share of the whole, over the share of the piece. */
    const excess: number[] = [0, 0, 0, 0, 0];
    for (let c: number = 0; c < 3; ++c) {
      const [, a, b, d]: Float64Array = way.coefficients.subarray(
        4 * (3 * piece + c),
        4 * (3 * piece + c) + 4,
      );
      const speed: readonly number[] = [
        a!,
        2 * b! * length,
        3 * d! * length * length,
      ];
      const factor: number = c === 1 ? -least * least : 1 - least * least;
      speed.forEach((one, i) =>
        speed.forEach((other, j) => (excess[i + j]! += factor * one * other)),
      );
    }
    const cuts: readonly number[] = [0, ...rootsBetween(excess, 0, 1, NEAR), 1];
    for (let cut: number = 1; cut < cuts.length; ++cut) {
      const middle: number = (cuts[cut - 1]! + cuts[cut]!) / 2;
      if (excess.reduceRight((sum, one) => sum * middle + one, 0) >= 0)
        continue;
      const [from, to]: readonly [number, number] = [
        cuts[cut - 1] === 0 ? begin : begin + cuts[cut - 1]! * length,
        cuts[cut] === 1 ? way.times[piece + 1]! : begin + cuts[cut]! * length,
      ];
      const before: readonly [number, number] | undefined = stretches.at(-1);
      if (before && before[1] === from)
        stretches[stretches.length -
        1] = [before[0], to];
      else stretches.push([from, to]);
    }
  }
  return stretches;
}

/** Share of a piece up to which the border of a steep stretch is found. */
const NEAR = 1e-9;
