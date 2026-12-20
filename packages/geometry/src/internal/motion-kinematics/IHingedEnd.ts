import type {
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
} from "@automovie/interface";

/**
 * The end joint as its rotation error reads it
 * (`prepareFitHingedRotationError`): its clinical basis, rest frame, range and
 * the inverse of its fixed rest rotation.
 */
export interface IHingedEnd {
  /**
   * The end joint's clinical basis, admitted and normalized.
   */
  basis: IAutoMovieJointAxes;

  /**
   * Its rest frame, when the rig gives one.
   */
  frame: IAutoMovieRestFrame | undefined;

  /**
   * Its resolved range of motion.
   */
  constraint: IAutoMovieJointConstraint | null;

  /**
   * The inverse of the fixed rotation from the mid bone to the end joint's
   * rest.
   */
  restInverse: IAutoMovieQuaternion;
}
