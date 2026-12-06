import type { IWalkReachSwingFoot } from "./IWalkReachSwingFoot";
import { WALK_REACH_SWING_SETTLED } from "./WALK_REACH_SWING_SETTLED";

/**
 * A ranged foot raised by what its lowest point still sinks under its target,
 * the closed-form last step of `searchWalkReachSwingLift`.
 * Parameter read: The foot at a lift.
 * Parameter target: The lowest point's target height, metres.
 * Returns: The foot, its lowest point no lower than the settled tolerance
 * under the target.
 */
export function raiseWalkReachSwingFoot(
  read: IWalkReachSwingFoot,
  target: number,
): IWalkReachSwingFoot {
  return read.low >= target - WALK_REACH_SWING_SETTLED
    ? read
    : {
        ...read,
        ankle: { ...read.ankle, y: read.ankle.y + target - read.low },
        low: target,
      };
}
