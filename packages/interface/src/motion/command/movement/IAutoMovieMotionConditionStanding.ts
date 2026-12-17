import type { IAutoMovieMotionHumanScheduledInstantReference } from "../../human/templates/interaction/IAutoMovieMotionHumanScheduledInstantReference";

/**
 * Require joints to stand at stated values throughout an interval, such as an
 * elevator at a landing with its doors open while someone steps aboard.
 *
 * It holds at a second when every named joint is at rest at its value there.
 * Both ends of the interval count, so a joint that arrives exactly at `from`
 * or leaves exactly at `to` holds it.
 */
export interface IAutoMovieMotionConditionStanding {
  /** The condition on resting joints. */
  readonly type: "standing";

  /** The subject whose joints stand. */
  readonly subject: string;

  /** Each joint's value by link, in the joint's unit. At least one. */
  readonly links: Readonly<Record<string, number>>;

  /** The first instant judged: a film second, or an event of an action or cue track. */
  readonly from: number | IAutoMovieMotionHumanScheduledInstantReference;

  /** The last instant judged, after `from`. */
  readonly to: number | IAutoMovieMotionHumanScheduledInstantReference;
}
