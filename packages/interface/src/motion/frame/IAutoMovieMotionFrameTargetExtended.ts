import type { AutoMovieHumanSide } from "../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";

/**
 * The point of a line at which the acting performer's limb is stretched to a
 * share of its length, read at the same second, such as the point of a
 * throw-in's release line the arms reach.
 *
 * The frame keeps the line's axes.
 *
 * @todo Waits for the engine to aim at a site on any link or at a point of any
 *   surface. Then that frame replaces this target.
 */
export interface IAutoMovieMotionFrameTargetExtended {
  /** The variant. */
  type: "extended";

  /** The line: it starts at this frame's origin and runs along its +Z. */
  of: IAutoMovieMotionFrameTarget;

  /** The limb that reaches along the line. */
  limb: "arm" | "leg";

  /** Its side. */
  side: AutoMovieHumanSide;

  /**
   * The distance from the shoulder or the hip to the point, a share of the
   * limb's length to the wrist or the ankle.
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  share: number;
}
