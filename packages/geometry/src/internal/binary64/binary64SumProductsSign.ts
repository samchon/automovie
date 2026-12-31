import type { IAutoMovieBinary64Dyadic } from "@automovie/interface";

import type { IBinary64SumProductsSignProduct } from "./IBinary64SumProductsSignProduct";
import { MINIMUM_NORMAL_BINARY64 } from "./MINIMUM_NORMAL_BINARY64";
import { decomposeFiniteBinary64 } from "./binary64Operations/decomposeFiniteBinary64";

/**
 * Return the exact sign of a sum of products of finite binary64 factors.
 *
 * Each term lists its factors, and an empty term is one. Never returns
 * `undefined`.
 *
 * The rounded sum decides whenever it exceeds its own error, the first stage
 * of Shewchuk's adaptive predicates (Adaptive Precision Floating-Point
 * Arithmetic and Fast Robust Geometric Predicates, 1997, section 4). A term of
 * `k` factors carries at most `k` roundings and joins a sum of `n` terms with
 * at most `n` more, so the error is below `(k + n) u` times the sum of the
 * magnitudes to first order (Higham, Accuracy and Stability of Numerical
 * Algorithms, 2nd ed., sections 3.1 and 4.2). The bound takes `2 u`, which
 * covers the higher orders and its own rounding. Any closer sum, and any
 * product that left the normal range, is evaluated in integers.
 */
export function binary64SumProductsSign(
  terms: readonly (readonly number[])[],
): -1 | 0 | 1 | undefined {
  let sum: number = 0;
  let magnitude: number = 0;
  let longest: number = 0;
  let resolved: boolean = true;
  for (let at: number = 0; at < terms.length; ++at) {
    const factors: readonly number[] = terms[at]!;
    let product: number = 1;
    for (
      let factorIndex: number = 0;
      factorIndex < factors.length;
      ++factorIndex
    ) {
      const factor: number = factors[factorIndex]!;
      if (factor === 0) {
        product = 0;
        break;
      }
      product *= factor;
      // A smaller product may have lost bits to gradual underflow, which no
      // relative error bound covers.
      if (Math.abs(product) < MINIMUM_NORMAL_BINARY64) resolved = false;
    }
    sum += product;
    magnitude += Math.abs(product);
    if (factors.length > longest) longest = factors.length;
  }
  const error: number =
    (terms.length + longest) * Number.EPSILON * magnitude;
  if (resolved && Math.abs(sum) > error) return sum < 0 ? -1 : 1;
  return exactSign(terms);
}

function exactSign(terms: readonly (readonly number[])[]): -1 | 0 | 1 {
  const products: IBinary64SumProductsSignProduct[] = [];
  let minimum: number = Infinity;
  for (const factors of terms) {
    let integer: bigint = 1n;
    let exponent: number = 0;
    for (const value of factors) {
      if (value === 0) {
        integer = 0n;
        break;
      }
      const factor: IAutoMovieBinary64Dyadic = decomposeFiniteBinary64(value);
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
