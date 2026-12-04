import type { LimbValues } from "./LimbValues";

/**
 * Each limb bone's standing direction, degrees from straight down toward the
 * front, from the top of each limb down.
 */
export interface IStance {
  /** A fore limb's bones. */
  fore: LimbValues;

  /** A hind limb's bones. */
  hind: LimbValues;
}
