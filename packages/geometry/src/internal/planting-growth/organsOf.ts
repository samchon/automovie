import type { IAutoMoviePlantingOrgan } from "@automovie/interface";

/** How many of an organ the recipe asks of one grown limb of this length. */
export function organsOf(
  organ: IAutoMoviePlantingOrgan,
  level: number,
  length: number,
): number {
  return level < organ.minLevel ? 0 : Math.floor(organ.density * length);
}
