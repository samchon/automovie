import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ClinicalAxis } from "./ClinicalAxis";

/**
 * A joint that turns along when the limb that it carries is raised.
 *
 * The raise `e` is the angle between the limb and `from`. Above `after`, with
 * `over = e - after`, the joint turns by `share * over^2 / (over + ease)`. So it sets in without a
 * jump in speed and comes to `share` degrees for each degree.
 */
export interface IHumanJointFollow {
  /** The joint that turns along. */
  bone: string;

  /** Which of its angles. */
  axis: ClinicalAxis;

  /** The joint that it carries, where the raised limb begins. */
  of: string;

  /** The next joint, where the limb ends. */
  toward: string;

  /** Direction from which the raise counts, as the body stands at rest. */
  from: IAutoMovieVector3;

  /** Raise up to which the joint stays still, degrees. */
  after: number;

  /** Degrees of turn for one degree of raise, far above `after`. */
  share: number;

  /** How gradually the turn sets in, degrees, above zero. */
  ease: number;
}
