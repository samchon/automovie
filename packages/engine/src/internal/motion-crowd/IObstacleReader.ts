import type { DistanceAt as SteerCrowdContactsDistanceAt } from "../crowd-motion/steer-crowd-contacts/DistanceAt";

import type { IPlaced } from "./IPlaced";

/**
 * The steering and contact readers for one obstacle.
 */
export interface IObstacleReader {
  place: (t: number) => IPlaced;
  distanceAt: SteerCrowdContactsDistanceAt;
}
