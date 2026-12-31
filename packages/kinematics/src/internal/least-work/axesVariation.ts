import { AutoMovieGeometryMath } from "@automovie/geometry";

import { PRODUCT_WAYS } from "./PRODUCT_WAYS";
import { multiplyVariation } from "./multiplyVariation";

/**
 * Bound the rates of an attitude whose axes follow two unit directions that stay square to each other.
 *
 * The third axis is their product, and the matrix of an attitude is no longer than its three columns
 * together. The spin is the rate of the matrix times the matrix turned back, and half of the spin moves the
 * four numbers of the attitude. The answer holds for the matrix and for these numbers alike.
 *
 * @param first Greatest length of one direction and of its first to fourth rate.
 * @param second The same of the other one.
 */
export function axesVariation(first: Float64Array, second: Float64Array): Float64Array {
  const third: Float64Array = multiplyVariation(first, second);
  const matrix: Float64Array = first.map((rate: number, order: number): number =>
    order === 0 ? 1 : AutoMovieGeometryMath.hypot(rate, second[order]!, third[order]!));
  const spin: Float64Array = new Float64Array(4);
  const numbers: Float64Array = Float64Array.of(1, 0, 0, 0, 0);
  for (let order: number = 0; order < spin.length; ++order) {
    const ways: readonly number[] = PRODUCT_WAYS[order]!;
    for (let j: number = 0; j <= order; ++j)
      spin[order]! += ways[j]! * matrix[j + 1]! * matrix[order - j]!;
    for (let j: number = 0; j <= order; ++j)
      numbers[order + 1]! += (ways[j]! * spin[j]! * numbers[order - j]!) / 2;
  }
  return matrix.map((rate: number, order: number): number => Math.max(rate, numbers[order]!));
}
