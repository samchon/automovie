import type { IAutoMovieSwingTwistLimit } from "../skeleton/IAutoMovieSwingTwistLimit";

/** A swing-twist region measured from the rest pose. */
export interface IAutoMovieJointLimitSwingTwist {
  /** The variant. */
  type: "swing-twist";

  /** The region, degrees. */
  limit: IAutoMovieSwingTwistLimit;
}
