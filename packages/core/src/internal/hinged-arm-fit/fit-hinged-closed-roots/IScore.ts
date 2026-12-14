import type {
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/**
 * One candidate's reading, as the general search's score reads it.
 */
export interface IScore {
  /**
   * The upper joint's clinical record of this candidate.
   */
  joint: IAutoMovieJointPose;

  /**
   * The completed prefix `(upper world * upper) * fixed lower frame`.
   */
  above: IAutoMovieQuaternion;

  /**
   * Range overshoot of the upper and hinged joints plus any obstruction, zero
   * when legal.
   */
  overshoot: number;

  /**
   * The score without the displayed rotation error, which the exact score
   * adds.
   */
  deviation: number;
}
