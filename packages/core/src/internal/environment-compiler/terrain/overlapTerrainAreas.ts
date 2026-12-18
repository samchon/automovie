import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { subtractBed } from "../../graded-ground/subtractBed";
import { readTerrainCorners } from "./readTerrainCorners";

/**
 * Whether two areas, given as convex pieces, share more than a border. Pieces
 * within the clip distance of each other only touch.
 */
export function overlapTerrainAreas(
  one: readonly (readonly IAutoMoviePlanarPoint[])[],
  other: readonly (readonly IAutoMoviePlanarPoint[])[],
): boolean {
  return one.some((piece: readonly IAutoMoviePlanarPoint[]): boolean =>
    other.some(
      (area: readonly IAutoMoviePlanarPoint[]): boolean =>
        subtractBed(readTerrainCorners(piece), readTerrainCorners(area))
          .inside !== null,
    ),
  );
}
