import type { QuadrupedProportionsLimbValues } from "./QuadrupedProportionsLimbValues";

/**
 * Each limb bone's standing direction, degrees from straight down toward the
 * front, from the top of each limb down. A limb that the body's `chains` state
 * has none.
 */
export interface IQuadrupedProportionsStance {
  /** A fore limb's bones. */
  fore?: QuadrupedProportionsLimbValues;

  /** A hind limb's bones. */
  hind?: QuadrupedProportionsLimbValues;
}
