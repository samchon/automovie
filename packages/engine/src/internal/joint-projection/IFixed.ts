import type {
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/*
 * One source-fixed factor and its optional distinct null-rest factor.
 */
export interface IFixed {
  kind: "fixed";

  /**
   * Fixed clinical coordinate whose actual reference representation selects the
   * factor.
   */
  read: (joint: IAutoMovieJointPose) => number | null;

  /**
   * Original numeric-coordinate factor, composed at its original preparation
   * site.
   */
  factor: IAutoMovieQuaternion;
  /**
   * Null-mode bit, zero when null has the same exact rig angle or is not
   * admitted.
   */
  bit: number;
  /**
   * Lazy actual rig-zero factor; never an incoming target or scored result.
   */
  rest: IAutoMovieQuaternion;
}
