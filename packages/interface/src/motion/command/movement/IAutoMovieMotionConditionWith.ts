import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionFrameTargetLink } from "../../frame/IAutoMovieMotionFrameTargetLink";
import type { IAutoMovieMotionHumanScheduledInstantReference } from "../../human/templates/interaction/IAutoMovieMotionHumanScheduledInstantReference";

/**
 * Require a body on a moving support to go the support's way, such as a walker
 * who climbs a running escalator.
 *
 * It is judged once over the whole interval. It holds when the body's
 * displacement relative to the support does not point against the support's
 * own displacement. A body that stands still on the support holds it, and one
 * that walks against it breaks it even when the support carries it along.
 */
export interface IAutoMovieMotionConditionWith {
  /** The condition on a direction of travel. */
  readonly type: "with";

  /** The body, read live. Only its position is read. */
  readonly body: IAutoMovieMotionFrameTarget;

  /** The link that carries the support, such as a conveyor's band. */
  readonly support: IAutoMovieMotionFrameTargetLink &
    Required<Pick<IAutoMovieMotionFrameTargetLink, "entity">>;

  /**
   * The instant the body starts over the support: a film second, or an event of
   * an action or cue track.
   */
  readonly from: number | IAutoMovieMotionHumanScheduledInstantReference;

  /** The instant it has gone over it, after `from`. */
  readonly to: number | IAutoMovieMotionHumanScheduledInstantReference;
}
