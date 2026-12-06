import type { IAutoMovieAngleRange } from "@automovie/interface";

/**
 * Whether an axis's cone anchor is zero (`clampJointRom`'s `nearestNeutral`): a
 * range holding zero, or an immobile axis.
 */
export function holdsZero(range: IAutoMovieAngleRange | null): boolean {
  return range === null || (range.min <= 0 && range.max >= 0);
}
