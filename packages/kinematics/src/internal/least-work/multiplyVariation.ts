/** Factors of the product rule: how many ways lead to order `k` with `j` of them in the first factor. */
const WAYS: readonly (readonly number[])[] = [
  [1],
  [1, 1],
  [1, 2, 1],
  [1, 3, 3, 1],
  [1, 4, 6, 4, 1],
];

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
  const product: Float64Array = new Float64Array(WAYS.length);
  for (let order: number = 0; order < WAYS.length; ++order) {
    const ways: readonly number[] = WAYS[order]!;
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
