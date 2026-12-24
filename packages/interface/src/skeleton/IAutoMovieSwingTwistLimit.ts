import type { IAutoMovieRestFrame } from "../pose/IAutoMovieRestFrame";
import type { IAutoMovieAngleRange } from "./IAutoMovieAngleRange";
import type { IAutoMovieJointAxes } from "./IAutoMovieJointAxes";

/**
 * The swing-and-twist limit of a ball joint.
 *
 * It can state the axes and the rest frame that it was measured in. A reader that knows
 * only the limit then reads it alike for every body, and none finds them by the name of a
 * bone.
 */
export interface IAutoMovieSwingTwistLimit {
  /**
   * The limb's turn about its own long axis from the rest pose by swing-twist
   * decomposition, in degrees; positive external, negative internal.
   */
  twist: IAutoMovieAngleRange;

  /**
   * The farthest the limb's long axis may point from its rest direction, in
   * degrees, below 180 so the antipode lies outside the range; defaults to the
   * flexion and abduction intervals' reach when absent.
   *
   * @exclusiveMaximum 180
   */
  reach?: number;

  /**
   * The axes that the limit was stated in. They serve a reader that has no axes of the
   * bone. Without them such a reader takes the default basis.
   */
  axes?: IAutoMovieJointAxes;

  /** The rest frame that lifts the clinical angles of the limit; none reads them as they are. */
  frame?: IAutoMovieRestFrame;

  /**
   * The measured border of the directions of the limb, in degrees from its rest direction,
   * each below 180. The values stand at even steps once around the twist axis of `axes`,
   * from its flexion axis on, and between two of them the border runs straight.
   *
   * It takes the place of what the intervals of flexion and abduction reach, so to narrow
   * the directions, state `reach` or another border. A bone that turns about other axes than
   * `axes` keeps the reach of its intervals.
   *
   * @minItems 3
   */
  border?: readonly number[];
}