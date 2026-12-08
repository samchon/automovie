import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanFitFloorVector } from "./IHumanFitFloorVector";

/**
 * A point's signed distance inside one half-plane of a reading's base.
 * Parameter anchor: The half-plane's anchor, its own of `IReading.anchors`.
 * Parameter normal: Its unit inward direction, its own of `IReading.normals`.
 * Returns: The reader of the metres, positive inside, at a point, world metres;
 * its height is not read.
 */
export function prepareHumanFitBalanceDistance(
  anchor: IHumanFitFloorVector,
  normal: IHumanFitFloorVector,
): (point: IAutoMovieVector3) => number {
  return (point: IAutoMovieVector3): number =>
    normal.x * (point.x - anchor.x) + normal.z * (point.z - anchor.z);
}
