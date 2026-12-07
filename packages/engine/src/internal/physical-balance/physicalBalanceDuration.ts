import { PHYSICAL_BALANCE_CLEARANCE } from "./PHYSICAL_BALANCE_CLEARANCE";
import { PHYSICAL_BALANCE_MINIMUM_JERK } from "./PHYSICAL_BALANCE_MINIMUM_JERK";
import { PHYSICAL_BALANCE_MINIMUM_SWING } from "./PHYSICAL_BALANCE_MINIMUM_SWING";

export function physicalBalanceDuration(
  distance: number,
  height: number,
  acceleration: number,
): number {
  return Math.max(
    PHYSICAL_BALANCE_MINIMUM_SWING,
    Math.sqrt(
      Math.max(PHYSICAL_BALANCE_MINIMUM_JERK * distance, PHYSICAL_BALANCE_CLEARANCE * height) / acceleration,
    ),
  );
}
