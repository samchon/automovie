import { MINIMUM_NORMAL_BINARY64 } from "../../binary64/MINIMUM_NORMAL_BINARY64";

/** Whether a column length is positive and subnormal. */
export function isSubnormalScale(scale: number): boolean {
  return scale > 0 && scale < MINIMUM_NORMAL_BINARY64;
}
