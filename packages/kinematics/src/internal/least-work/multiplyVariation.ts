import { PRODUCT_WAYS } from "./PRODUCT_WAYS";

/**
 * Bound the rates of a product by those of its factors.
 *
 * Both rows hold the greatest length of the value and of its first to fourth rate. The
 * length of a product is at most the product of the lengths, so the product rule holds
 * for the bounds with every sign made positive. A factor of 0 stays 0 beside one without
 * a bound.
 */
export function multiplyVariation(
  first: Float64Array,
  second: Float64Array,
): Float64Array {
  const product: Float64Array = new Float64Array(PRODUCT_WAYS.length);
  for (let order: number = 0; order < PRODUCT_WAYS.length; ++order) {
    const ways: readonly number[] = PRODUCT_WAYS[order]!;
    let sum: number = 0;
    for (let j: number = 0; j <= order; ++j) {
      const a: number = first[j]!;
      const b: number = second[order - j]!;
      if (a !== 0 && b !== 0) sum += ways[j]! * a * b;
    }
    product[order] = sum;
  }
  return product;
}
