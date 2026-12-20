import type {
  AutoMovieClinicalAxis,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieRestFrame,
} from "@automovie/interface";

/*
 * Actual fixed-rig inputs, already selected by the projector's box eligibility
 * gate.
 */
export interface IProps {
  /**
   * Original normalized clinical axes.
   */
  basis: IAutoMovieJointAxes;
  /**
   * Original clinical affine frame, unchanged for this operation.
   */
  frame: IAutoMovieRestFrame | undefined;
  /**
   * Null-ROM coordinates collected at the projector's original range-read site.
   */
  immobile: readonly AutoMovieClinicalAxis[];
  /**
   * Positive-width coordinates in the original F/A/T ordering.
   */
  mobile: readonly AutoMovieClinicalAxis[];
  /**
   * Canonical numeric-zero immobile seed, or each numeric fixed range's
   * minimum.
   */
  fixed: IAutoMovieJointPose;
  /**
   * Original actual quaternion factor order.
   */
  order: readonly AutoMovieClinicalAxis[];
}
