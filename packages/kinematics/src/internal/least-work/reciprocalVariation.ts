import { PRODUCT_WAYS } from "./PRODUCT_WAYS";

/**
 * Bound one divided by a number, and its first to fourth rate.
 *
 * Both multiplied give 1, so the product rule gives one rate after the other.
 *
 * @param rates Greatest size of the number and of its first to fourth rate.
 * @param least Least size of the number, above 0.
 */
export function reciprocalVariation(rates: Float64Array, least: number): Float64Array {
  const found: Float64Array = Float64Array.of(1 / least, 0, 0, 0, 0);
  for (let order: number = 1; order <= 4; ++order) {
    let sum: number = 0;
    for (let j: number = 1; j <= order; ++j)
      sum += PRODUCT_WAYS[order]![j]! * rates[j]! * found[order - j]!;
    found[order] = sum / least;
  }
  return found;
}
