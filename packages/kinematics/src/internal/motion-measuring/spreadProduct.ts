import { spreadTimes } from "./spreadTimes";

/**
 * Bound how far a product can be from the one in the middle.
 *
 * It holds for every product whose size is at most that of both factors, as a cross product.
 *
 * @param x Size of the first factor in the middle.
 * @param dx How far the first factor can be from there.
 * @param y Size of the second factor in the middle.
 * @param dy How far the second factor can be from there.
 */
export function spreadProduct(x: number, dx: number, y: number, dy: number): number {
  return spreadTimes(x + dx, dy) + spreadTimes(dx, y);
}
