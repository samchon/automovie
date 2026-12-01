import type { AutoMovieHumanoidRegion } from "@automovie/interface";

import type { IHumanTrunkReading } from "./IHumanTrunkReading";
import type { IHumanTrunkSurface } from "./IHumanTrunkSurface";

/*
 * A region's world-metre point and unit outward normal from a trunk reading
 * that requested it.
 */
export function readHumanTrunkRegion(
  reading: IHumanTrunkReading,
  region: AutoMovieHumanoidRegion,
): IHumanTrunkSurface {
  return reading.surfaces[reading.regions.indexOf(region)]!;
}
