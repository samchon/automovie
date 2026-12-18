import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanScheduledInstantReference } from "../../human/templates/interaction/IAutoMovieMotionHumanScheduledInstantReference";

/**
 * Require a body to face something throughout an interval, such as a rider who
 * looses to the left as the horse passes the mark.
 *
 * It holds at a second when the bearing from the body's origin to the other's
 * origin lies within `half` degrees of the aim, both directions read on the
 * floor. The verdict names the windows in which it holds, so an author can
 * move the shot into one.
 */
export interface IAutoMovieMotionConditionFacing {
  /** The condition on a heading. */
  readonly type: "facing";

  /** The body, read live. Its heading is its frame's +Z on the floor. */
  readonly body: IAutoMovieMotionFrameTarget;

  /** What it faces, read live. Only its position is read. */
  readonly toward: IAutoMovieMotionFrameTarget;

  /**
   * The aim's direction from the body's heading, degrees about +Y, positive
   * toward the body's left (+X).
   */
  readonly aim: number;

  /**
   * Degrees either side of the aim, inclusive.
   *
   * @exclusiveMinimum 0
   */
  readonly half: number;

  /** The first instant judged: a film second, or an event of an action or cue track. */
  readonly from: number | IAutoMovieMotionHumanScheduledInstantReference;

  /** The last instant judged, after `from`. */
  readonly to: number | IAutoMovieMotionHumanScheduledInstantReference;
}
