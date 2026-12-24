import type { QuadrupedProportionsLimbValues } from "./QuadrupedProportionsLimbValues";

/**
 * Bone lengths as fractions of withers height: each limb's four from the top
 * down, and the trunk's span. A limb that the body's `chains` state has none.
 */
export interface IQuadrupedProportionsLengths {
  /** A fore limb's bones. */
  fore?: QuadrupedProportionsLimbValues;

  /** A hind limb's bones. */
  hind?: QuadrupedProportionsLimbValues;

  /** The trunk's span from the hip joints ahead, to the shoulders. */
  trunk: number;

  /**
   * Whether `trunk` runs on to the point of the breast. The shoulders then lie
   * the barrel's half depth behind that point.
   */
  breast?: true;
}
