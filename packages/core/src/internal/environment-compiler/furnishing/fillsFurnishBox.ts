import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { measurePlanarArea } from "../../planar-area/measurePlanarArea";
import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import type { IFurnishBox } from "./IFurnishBox";
import { boundFurnishArea } from "./boundFurnishArea";

/**
 * Whether areas that do not overlap fill a rectangle along the axes, so that the
 * rectangle about them stands for them without loss.
 */
export function fillsFurnishBox(
  areas: readonly (readonly IAutoMoviePlanarPoint[])[],
): boolean {
  const { minX, maxX, minZ, maxZ }: IFurnishBox = boundFurnishArea(
    areas.flat(),
  );
  const filled: number = areas.reduce(
    (sum, area): number => sum + Math.abs(measurePlanarArea(area)),
    0,
  );
  return (
    (maxX - minX) * (maxZ - minZ) - filled <=
    ENVIRONMENT_TOUCH * (maxX - minX + maxZ - minZ)
  );
}
