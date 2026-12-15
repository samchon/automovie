import type { IAutoMovieViewPart } from "@automovie/interface";

import { humanHeadMassPartFrontReading } from "./humanHeadMassPartFrontReading";

/**
 * Local transverse radius, not a footprint minimum or a measured tissue radius.
 */
export function humanHeadMassPartFrontRadiusAt(
  part: IAutoMovieViewPart,
  y: number,
  z: number,
): number {
  return humanHeadMassPartFrontReading(part, y, z).radius;
}
