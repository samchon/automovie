import type { IHumanHairRandom } from "./IHumanHairRandom";

/** Uniform draw between two values. */
export function rangeHumanHair(
  random: IHumanHairRandom,
  low: number,
  high: number,
): number {
  return low + (high - low) * random.next();
}
