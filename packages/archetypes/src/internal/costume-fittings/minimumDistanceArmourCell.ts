import type { IAutoMovieVector3 } from "@automovie/interface";

import { distanceArmourCell } from "./distanceArmourCell";

/**
 * The least centre-to-face distance of one complete authored outer course.
 */
export function minimumDistanceArmourCell(
  faces: Iterable<readonly IAutoMovieVector3[]>,
  centre: IAutoMovieVector3,
): number {
  let minimum: number = Infinity;
  for (const face of faces) {
    const support: number = distanceArmourCell(face, centre);
    if (support <= 0)
      throw new RangeError(
        "Armour outer course requires positive face support",
      );
    minimum = Math.min(minimum, support);
  }
  if (minimum === Infinity)
    throw new RangeError("Armour outer course requires at least one face");
  return minimum;
}
