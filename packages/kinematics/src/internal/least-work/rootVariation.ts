import { PRODUCT_WAYS } from "./PRODUCT_WAYS";

/**
 * Bound the first to fourth rate of a square root by those of the number under it.
 *
 * That number is the root times itself, so the product rule gives one rate after the other.
 *
 * @param square Greatest size of the number under the root and of its first to fourth rate.
 * @param least Least value of the root, above 0.
 */
export function rootVariation(square: Float64Array, least: number): Float64Array {
  const root: Float64Array = new Float64Array(5);
  root[0] = Math.sqrt(square[0]!);
  for (let order: number = 1; order <= 4; ++order) {
    let sum: number = square[order]!;
    for (let j: number = 1; j < order; ++j)
      sum += PRODUCT_WAYS[order]![j]! * root[j]! * root[order - j]!;
    root[order] = sum / (2 * least);
  }
  return root;
}
