import type { IAutoMoviePlantingPlacement } from "@automovie/interface";

/** Whether an accepted member already stands closer than the minimum spacing. */
export function crowded(
  placements: readonly IAutoMoviePlantingPlacement[],
  spacing: number,
  x: number,
  z: number,
): boolean {
  return placements.some(({ translation }): boolean => {
    const ox: number = translation.x - x;
    const oz: number = translation.z - z;
    return ox * ox + oz * oz < spacing;
  });
}
