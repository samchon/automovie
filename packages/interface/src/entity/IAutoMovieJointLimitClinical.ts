import type { IAutoMovieJointConstraint } from "../skeleton/IAutoMovieJointConstraint";

/**
 * Clinical boxes on flexion, abduction and twist, read on the joint's own
 * axes (`IAutoMovieJointConstraint`).
 */
export interface IAutoMovieJointLimitClinical {
  /** The variant. */
  type: "clinical";

  /** The boxes, degrees. */
  constraint: IAutoMovieJointConstraint;
}
