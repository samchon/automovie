import type { IAutoMovieJointConstraint } from "../skeleton/IAutoMovieJointConstraint";

/**
 * Clinical boxes on flexion, abduction and twist, read on the joint's own
 * axes (`IAutoMovieJointConstraint`).
 *
 * @todo Waits for the engine's one joint family, whose numbered coordinates
 *   each have an axis, a range and a unit. Then that joint replaces this type,
 *   and a clinical word is the label of a coordinate.
 */
export interface IAutoMovieJointLimitClinical {
  /** The variant. */
  type: "clinical";

  /** The boxes, degrees. */
  constraint: IAutoMovieJointConstraint;
}
