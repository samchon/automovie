import type { IWalkReachSwingFoot } from "./IWalkReachSwingFoot";
import { WALK_REACH_SWING_SETTLED } from "./WALK_REACH_SWING_SETTLED";
import { raiseWalkReachSwingFoot } from "./raiseWalkReachSwingFoot";

/**
 * The lift that puts a ranged foot's lowest point on its target: lift by each
 * pass's penetration while a pass at least halves it, as fast as a bisection
 * step; a slower pass (a gain over a half, nearing one at a straight leg) hands
 * over to a bisection on the lift, between the last lift and the lift to hip
 * height, where the foot hangs clear of any floor.
 * Parameter placed: The foot at a lift.
 * Parameter target: The lowest point's target height, metres.
 * Parameter ceiling: The lift to hip height, metres.
 * Returns: The foot at the lift found.
 */
export function searchWalkReachSwingLift(
  placed: (lift: number) => IWalkReachSwingFoot,
  target: number,
  ceiling: number,
): IWalkReachSwingFoot {
  let lift: number = 0;
  let read: IWalkReachSwingFoot = placed(0);
  while (read.low < target - WALK_REACH_SWING_SETTLED) {
    const next: IWalkReachSwingFoot = placed(lift + target - read.low);
    if (
      next.low >= target - WALK_REACH_SWING_SETTLED ||
      target - next.low <= (target - read.low) / 2
    ) {
      lift += target - read.low;
      read = next;
      continue;
    }
    let low: number = lift + target - read.low;
    let high: number = Math.max(low, ceiling);
    let above: IWalkReachSwingFoot = placed(high);
    while (high - low > WALK_REACH_SWING_SETTLED) {
      const middle: number = (low + high) / 2;
      const probe: IWalkReachSwingFoot = placed(middle);
      if (probe.low >= target) {
        high = middle;
        above = probe;
      } else if (probe.low >= target - WALK_REACH_SWING_SETTLED) {
        above = probe;
        break;
      } else low = middle;
    }
    return raiseWalkReachSwingFoot(above, target);
  }
  return read;
}
