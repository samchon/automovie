import { upperProjectileShapeDeparture } from "./upperProjectileShapeDeparture";

/**
 * Round downward, making an unrepresentable enclosure inconclusive.
 */
export function lowerProjectileShapeDeparture(rounded: number): number {
  return -upperProjectileShapeDeparture(-rounded);
}
