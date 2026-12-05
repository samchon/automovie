import type {
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
} from "@automovie/interface";

/**
 * The hand's range and clinical axes the strain decomposes the wrist's swing
 * on.
 */
export interface IHumanBendStrainHand {
  /**
   * The hand's range of motion, or null where the rig gives none.
   */
  range: IAutoMovieJointConstraint | null;

  /**
   * The hand's clinical axes, or undefined where the rig gives none.
   */
  axes: IAutoMovieJointAxes | undefined;
}
