import { lowerProjectileShapeDeparture } from "./lowerProjectileShapeDeparture";
import { upperProjectileShapeDeparture } from "./upperProjectileShapeDeparture";

/**
 * Raise a candidate norm until its lower squared endpoint encloses the sum.
 */
export function sqrtProjectileShapeDepartureUpper(square: number): number {
  let root: number = Math.sqrt(square);
  while (root > 0 && root !== Infinity) {
    const squared: number = root * root;
    if (
      squared === Infinity ||
      lowerProjectileShapeDeparture(squared) >= square
    )
      break;
    root = upperProjectileShapeDeparture(root);
  }
  return root;
}
