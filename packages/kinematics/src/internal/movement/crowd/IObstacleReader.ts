import type { DistanceAt } from "./DistanceAt";
import type { IPlaced } from "./IPlaced";

/**
 * The steering and contact readers for one obstacle.
 */
export interface IObstacleReader {
  place: (t: number) => IPlaced;
  distanceAt: DistanceAt;
}
