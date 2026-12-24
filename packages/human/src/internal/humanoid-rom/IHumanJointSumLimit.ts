import type { ClinicalAxis } from "./ClinicalAxis";

/**
 * A range that several joints share: the bounds of a weighted sum of their angles.
 *
 * Joints that each stay in range can together turn farther than the body does.
 */
export interface IHumanJointSumLimit {
  /** The angles whose sum is bounded. */
  of: IHumanJointSumLimit.ITerm[];

  /** Least sum, degrees. */
  least: number;

  /** Greatest sum, degrees. */
  most: number;
}
export namespace IHumanJointSumLimit {
  /** One angle of a sum. */
  export interface ITerm {
    /** The joint. */
    bone: string;

    /** Which of its angles. */
    axis: ClinicalAxis;

    /** Its factor. */
    weight: number;
  }
}
