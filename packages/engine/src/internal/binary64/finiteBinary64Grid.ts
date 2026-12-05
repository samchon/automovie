import type { IAutoMovieBinary64Dyadic } from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";

/**
 * Place finite doubles on their finest common dyadic grid as exact integers.
 *
 * The grid exponent is the least among nonzero values, so no bit is lost. Zeros
 * map to zero.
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
