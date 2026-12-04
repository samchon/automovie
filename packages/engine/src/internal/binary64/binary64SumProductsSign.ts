import type { IAutoMovieBinary64Dyadic } from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";

/*
 * Find the exact sign of a sum of products of finite binary64 inputs.
 * Parameter terms: Additive terms, each a list of factors; an empty product is one.
 * Returns: Negative, zero or positive sign. Factors are finite by contract;
 * the result type keeps `undefined` only for its existing callers' checks.
 */
export function binary64SumProductsSign(
  terms: readonly (readonly number[])[],
): -1 | 0 | 1 | undefined {
  const products: IBinary64SumProductsSignProduct[] = [];
  let minimum: number = Infinity;
  for (const factors of terms) {
    let integer: bigint = 1n;
    let exponent: number = 0;
    for (const value of factors) {
      const factor: IAutoMovieBinary64Dyadic =
        AutoMovieEngineMath.decomposeFiniteBinary64(value);
      integer *= factor.significand;
      exponent += factor.exponent;
    }
    if (integer !== 0n) {
      products.push({ integer, exponent });
      minimum = Math.min(minimum, exponent);
    }
  }
  let total: bigint = 0n;
  for (const product of products)
    total += product.integer << BigInt(product.exponent - minimum);
  return total < 0n ? -1 : total > 0n ? 1 : 0;
}

interface IBinary64SumProductsSignProduct {
  integer: bigint;
  exponent: number;
}
