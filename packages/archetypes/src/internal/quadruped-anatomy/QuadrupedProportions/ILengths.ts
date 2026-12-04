import type { LimbValues } from "./LimbValues";

/**
 * Bone lengths as fractions of withers height: each limb's four from the top
 * down, and the trunk's span.
 */
export interface ILengths {
  /** A fore limb's bones. */
  fore: LimbValues;

  /** A hind limb's bones. */
  hind: LimbValues;

  /** The trunk's span from shoulder to hip. */
  trunk: number;
}
