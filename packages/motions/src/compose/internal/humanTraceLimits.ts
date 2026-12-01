import type { IHumanKnotTimingLimit } from "../../posture/internal/IHumanKnotTimingLimit";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanDefault } from "@automovie/interface";

import {
  type IHumanTraceDefaulted,
  prepareHumanTraceDefaulted,
} from "./humanTraceDefaulted";

/*
 * A traced path's layout, timing, pass size and contact windows, shared by
 * `AutoMovieMotionHumanTrace.along` and `AutoMovieMotionHumanReach`'s `trace`
 * stage, so a path traced either way lies, times and varies the same.
 */

/*
 * The hand's rate limits the path is timed under, for this occurrence, and
 * their uses.
 */
export function humanTraceLimits(
  context: IAutoMovieMotionHumanActionContext,
): IHumanTraceLimits {
  const defaulted: (
    key: IAutoMovieMotionHumanDefault.Key,
  ) => IHumanTraceDefaulted = prepareHumanTraceDefaulted(context);
  const velocity: IHumanTraceDefaulted = defaulted("trace.velocity");
  const acceleration: IHumanTraceDefaulted = defaulted("trace.acceleration");
  return {
    limit: { velocity: velocity.value, acceleration: acceleration.value },
    uses: [velocity.use, acceleration.use],
  };
}

/*
 * The rate limits a path is timed under.
 */
export interface IHumanTraceLimits {
  /*
   * The limits.
   */
  limit: IHumanKnotTimingLimit;

  /*
   * The defaults they were read from.
   */
  uses: readonly IAutoMovieMotionHumanDefault.IUse[];
}
