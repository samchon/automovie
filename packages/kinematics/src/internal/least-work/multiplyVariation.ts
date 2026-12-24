/** Factors of the product rule: how many ways lead to order `k` with `j` of them in the first factor. */
const WAYS: readonly (readonly number[])[] = [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1], [1, 4, 6, 4, 1]];

/**
 * Bound the rates of a product by those of its factors.
 *
 * Both rows hold the greatest length of the value and of its first to fourth rate. The
 * length of a product is at most the product of the lengths, so the product rule holds
 * for the bounds with every sign made positive. A factor of 0 stays 0 beside one without
 * a bound.
 */
export function multiplyVariation(first: Float64Array, second: Float64Array): Float64Array {
  return Float64Array.from(WAYS, (ways: readonly number[], order: number): number =>
    ways.reduce((sum: number, count: number, j: number): number => {
      const [a, b]: readonly [number, number] = [first[j]!, second[order - j]!];
      return a === 0 || b === 0 ? sum : sum + count * a * b;
    }, 0),
  );
}
