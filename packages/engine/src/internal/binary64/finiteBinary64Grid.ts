import type { IAutoMovieBinary64Dyadic } from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";

/*
 * Place a fixed population of finite doubles on its finest nonzero dyadic
 * grid and return each value's exact integer coordinate on that grid.
 *
 * The common exponent is the least exponent among nonzero values, so every
 * shift is nonnegative and no bit is lost. Zeros stay zero, and an all-zero
 * population maps to zeros. Exact orientation and in-circle predicates share
 * this placement beneath their own determinant expansions; callers admit
 * finiteness first.
 */
export function finiteBinary64Grid(values: readonly number[]): bigint[] {
  const numbers: IAutoMovieBinary64Dyadic[] = values.map(
    (value: number): IAutoMovieBinary64Dyadic =>
      AutoMovieEngineMath.decomposeFiniteBinary64(value),
  );
  let commonExponent: number = Infinity;
  for (const { significand, exponent } of numbers)
    if (significand !== 0n) commonExponent = Math.min(commonExponent, exponent);
  return numbers.map(
    ({ significand, exponent }: IAutoMovieBinary64Dyadic): bigint =>
      significand === 0n
        ? 0n
        : significand << BigInt(exponent - commonExponent),
  );
}
