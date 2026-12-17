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

  /** The trunk's span from shoulder to hip. */
  trunk: number;
}
