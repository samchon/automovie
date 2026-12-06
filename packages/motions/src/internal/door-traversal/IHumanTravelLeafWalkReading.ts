import type { IHumanTravelLeafWalkStance as IHumanTravelLeafWalkStance } from "./IHumanTravelLeafWalkStance";

/**
 * A stance read at a tick, with the way the stance has gone by it, metres
 * from its start.
 */
export interface IHumanTravelLeafWalkReading extends IHumanTravelLeafWalkStance {
  time: number;
  length: number;
}
