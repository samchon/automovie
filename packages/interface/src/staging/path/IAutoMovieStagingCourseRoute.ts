import type { IAutoMovieMotionTrajectory } from "../../motion/trajectory/IAutoMovieMotionTrajectory";
import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";
import type { IAutoMovieStagingAttitude } from "./IAutoMovieStagingAttitude";

/**
 * A frame along straight, circular and easing pieces on a ground.
 *
 * The pieces start where the frame is. Their plane is the XZ plane of `in`.
 */
export interface IAutoMovieStagingCourseRoute {
  /** The variant. */
  readonly type: "route";

  /** The frame that moves. */
  readonly frame: IAutoMovieFrameReference;

  /** The frame in which the pieces lie. It may itself move. */
  readonly in: IAutoMovieFrameReference;

  /**
   * The pieces in order.
   *
   * @minItems 1
   */
  readonly pieces: readonly IAutoMovieMotionTrajectory.ILeg[];

  /**
   * Bodies whose surface the way follows in height. Absent, the pieces' own rise
   * decides.
   */
  readonly onto?: readonly string[];

  /** The attitude on the way. */
  readonly attitude: IAutoMovieStagingAttitude;
}
