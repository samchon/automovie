import type { AutoMovieClinicalAxis } from "@automovie/interface";

/**
 * A range that several joints share: the bounds of a weighted sum of their angles.
 *
 * Joints that each stay in range can together turn farther than the body does.
 */
export interface IHumanJointSumLimit {
  /** The angles whose sum is bounded. */
  of: IHumanJointSumLimit.ITerm[];

  /** The angles at whose sum the bounds are read. Absent, that sum is zero. */
  by?: IHumanJointSumLimit.ITerm[];

  /** The bounds at rising values of `by`, linear between two and held beyond both ends. */
  bounds: IHumanJointSumLimit.IBound[];
}
export namespace IHumanJointSumLimit {
  /** One angle of a sum. */
  export interface ITerm {
    /** The joint. */
    bone: string;

    /** Which of its angles. */
    axis: AutoMovieClinicalAxis;

    /** Its factor. */
    weight: number;
  }

  /** The bounds at one value of `by`, degrees. */
  export interface IBound {
    /** The sum of `by`. */
    at: number;

    /** Least sum of `of`. */
    min: number;

    /** Greatest sum of `of`. */
    max: number;
  }
}
