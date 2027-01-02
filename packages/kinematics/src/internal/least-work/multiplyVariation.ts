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
  if (first[0] === 1 && first[1] === 0 && first[2] === 0 && first[3] === 0 && first[4] === 0) {
    // The sum starts at positive zero and skips a zero of either sign.
    for (let order = 0; order < product.length; ++order) {
      const value = second[order]!;
      if (value !== 0) product[order] = value;
    }
    return product;
  }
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
