import type { IAutoMoviePlantingFoliage } from "@automovie/interface";

/** Leaves that a recipe's foliage asks of one grown branch. */
export function leavesOf(
  foliage: IAutoMoviePlantingFoliage | null,
  level: number,
  length: number,
): number {
  return foliage === null || level < foliage.minLevel
    ? 0
    : Math.floor(foliage.density * length);
}
