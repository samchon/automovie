import type { IAutoMovieBinary64Dyadic } from "@automovie/interface";

import { AutoMovieCoreMath } from "../../../math/algebra/AutoMovieCoreMath";

/**
 * The exact product of doubles as a dyadic.
 */
export function dyadicProduct(
  values: readonly number[],
): IAutoMovieBinary64Dyadic {
  let integer: bigint = 1n;
  let exponent: number = 0;
  for (const value of values) {
    const term: IAutoMovieBinary64Dyadic =
      AutoMovieCoreMath.decomposeFiniteBinary64(value);
    integer *= term.significand;
    exponent += term.exponent;
  }
  return { significand: integer, exponent };
}
