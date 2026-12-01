import type { IMaximumScale } from "./IMaximumScale";

/*
 * Largest absolute component of a scale, the factor a sphere grows by.
 */
export function maximumScale(scale: IMaximumScale): number {
  return Math.max(Math.abs(scale.x), Math.abs(scale.y), Math.abs(scale.z));
}
