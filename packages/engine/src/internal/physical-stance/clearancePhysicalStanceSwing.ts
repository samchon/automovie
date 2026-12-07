import { PHYSICAL_BALANCE_CLEARANCE } from "../physical-balance/PHYSICAL_BALANCE_CLEARANCE";
import { PHYSICAL_STANCE_SWING_LIFT_SHARE } from "./PHYSICAL_STANCE_SWING_LIFT_SHARE";

export function clearancePhysicalStanceSwing(
  duration: number,
  mass: number,
  leg: number,
  gravity: number,
  height: number,
): number {
  return Math.min(
    height,
    (PHYSICAL_STANCE_SWING_LIFT_SHARE * mass * gravity * duration * duration) /
      (PHYSICAL_BALANCE_CLEARANCE * leg),
  );
}
