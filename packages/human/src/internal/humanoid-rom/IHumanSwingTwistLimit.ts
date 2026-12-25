import type { IHumanAngleRange } from "./IHumanAngleRange";
import type { IHumanJointAxes } from "./IHumanJointAxes";
import type { IHumanRestAngles } from "./IHumanRestAngles";

/** The limit of a ball joint by where its limb points and how far the limb turns about itself. */
export interface IHumanSwingTwistLimit {
  /** Turn of the limb about its own length from rest, degrees. External is positive. */
  twist: IHumanAngleRange;

  /**
   * The farthest that the limb points from its direction at rest, degrees, below 180. Absent, the
   * intervals of flexion and abduction tell it.
   */
  reach?: number;

  /** The axes that the limit was stated in. */
  axes?: IHumanJointAxes;

  /** What its clinical angles read at rest. */
  frame?: IHumanRestAngles;

  /**
   * The measured border of the directions of the limb, degrees from its direction at rest. The
   * values stand at even steps once around the twist axis, from the flexion axis on, and the
   * border runs straight between two. It takes the place of what the intervals reach.
   */
  border?: readonly number[];
}
