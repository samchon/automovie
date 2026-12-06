import type { QuadrupedProportionsLimbValues } from "./QuadrupedProportionsLimbValues";

/**
 * Mass shares, percent of body mass as a study prints them, for the trunk,
 * the neck, the head, the tail and each limb's four bones.
 */
export interface IQuadrupedProportionsMassShares {
  /** The trunk's share. */
  trunk: number;

  /** The neck's share. */
  neck: number;

  /** The head's share. */
  head: number;

  /** The tail's share. */
  tail: number;

  /** A fore limb's bones, from the top down. */
  fore: QuadrupedProportionsLimbValues;

  /** A hind limb's bones, from the top down. */
  hind: QuadrupedProportionsLimbValues;
}
