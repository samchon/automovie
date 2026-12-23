import type { IAutoMovieMotionFrameTargetSite } from "../../frame/IAutoMovieMotionFrameTargetSite";
import type { IAutoMovieMotionHumanRope } from "../templates/interaction/IAutoMovieMotionHumanRope";

/**
 * A level rope or bar crossed hand over hand beneath it.
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanBaseClimbLine {
  /** The variant's tag. */
  type: "line";

  /** A fixed prop's level bar affordance, with its length along site +X. */
  line: IAutoMovieMotionFrameTargetSite;

  /**
   * Require an uninterrupted hang on this line with the style's supports.
   * The compiler obtains the actual grips and base from the preceding action.
   */
  entry?: "hanging";

  /**
   * Metres the hands travel along the line, positive toward its +X. A crossing
   * entered hanging measures them from the leading hand.
   */
  along: number;

  /** The hang; by the hands alone (`hang`) when absent. */
  style?: IAutoMovieMotionHumanRope.Traverse;
}
