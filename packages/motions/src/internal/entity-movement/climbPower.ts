import { PROPELLER_SPEEDS } from "./PROPELLER_SPEEDS";

/** Full power up, cruise power level and idle down, revolutions per minute. */
export function climbPower(angle: number): number {
  return angle > 0
    ? PROPELLER_SPEEDS.full
    : angle < 0
      ? PROPELLER_SPEEDS.idle
      : PROPELLER_SPEEDS.cruise;
}
