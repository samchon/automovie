import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { polygonInside } from "../../planar-outline/polygonInside";
import type { ITerrainArea } from "./ITerrainArea";
import type { ITerrainPlaced } from "./ITerrainPlaced";

/**
 * The cuts that lie directly in a piece of land: inside its ring, in none of its
 * holes, and not on an island within another of those cuts.
 *
 * @param land The land. Its ring crosses none of the cuts.
 * @param cuts Areas that do not touch each other.
 */
export function nestTerrainCuts(
  land: ITerrainArea,
  cuts: readonly ITerrainPlaced[],
): ITerrainPlaced[] {
  const inside: ITerrainPlaced[] = cuts.filter(
    ({ area }: ITerrainPlaced): boolean =>
      polygonInside(area.outer, land.outer) &&
      !land.holes.some((hole: readonly IAutoMoviePlanarPoint[]): boolean =>
        polygonInside(area.outer, hole),
      ),
  );
  return inside.filter(
    (cut: ITerrainPlaced): boolean =>
      !inside.some(
        (other: ITerrainPlaced): boolean =>
          other !== cut && polygonInside(cut.area.outer, other.area.outer),
      ),
  );
}
