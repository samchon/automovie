import type { Bounds } from "../path-playing/Bounds";
import { chainBounds } from "../path-playing/chainBounds";
import { multiplyBounds } from "../path-playing/multiplyBounds";

/**
 * Greatest sizes of a vector divided by its length, and of the derivatives of that direction.
 *
 * @param vector Sizes of the vector.
 * @param square Sizes of its squared length.
 * @param least A squared length above 0 that it does not go below.
 */
export function boundUnit(vector: Bounds, square: Bounds, least: number): Bounds {
  const inverse: number = 1 / Math.sqrt(least);
  const squared: number = inverse * inverse;
  const third: number = inverse * squared;
  const fifth: number = third * squared;
  const seventh: number = fifth * squared;
  const [, first, second, triple, fourth]: Bounds = multiplyBounds(
    vector,
    // The derivatives of one over a square root.
    chainBounds(
      [inverse, third / 2, (3 * fifth) / 4, (15 * seventh) / 8, (105 * seventh * squared) / 16],
      square,
    ),
  );
  return [1, first, second, triple, fourth];
}
