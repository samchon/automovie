import { MINIMUM_NORMAL_SCALE } from "./MINIMUM_NORMAL_SCALE";

/** Whether a column length is positive and subnormal. */
export function isSubnormalScale(scale: number): boolean {
  return scale > 0 && scale < MINIMUM_NORMAL_SCALE;
}
