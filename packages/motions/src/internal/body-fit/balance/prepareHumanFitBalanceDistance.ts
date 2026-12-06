import type { IAutoMovieVector3 } from "@automovie/interface";
import type {
  IDistanceA,
} from "./prepare-human-fit-balance-distance/IDistanceA";
import type {
  IDistanceNormal,
} from "./prepare-human-fit-balance-distance/IDistanceNormal";

/**
 * A point's signed distance inside one half-plane of a reading's base.
 * Parameter anchor: The half-plane's anchor, its own of `IReading.anchors`.
 * Parameter normal: Its unit inward direction, its own of `IReading.normals`.
 * Returns: The reader of the metres, positive inside, at a point, world metres;
 * its height is not read.
 */
export function prepareHumanFitBalanceDistance(
  anchor: IDistanceA,
  normal: IDistanceNormal,
): (point: IAutoMovieVector3) => number {
  return (point: IAutoMovieVector3): number =>
    normal.x * (point.x - anchor.x) + normal.z * (point.z - anchor.z);
}
