import type { IHumanKnotTimingLimit } from "../../posture/internal/IHumanKnotTimingLimit";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanDefault } from "@automovie/interface";

import { humanTraceDefaulted } from "./humanTraceDefaulted";

/*
 * A traced path's layout, timing, pass size and contact windows, shared by
 * `AutoMovieMotionHumanTrace.along` and `AutoMovieMotionHumanReach`'s `trace`
 * stage, so a path traced either way lies, times and varies the same.
 */

/*
 * The hand's rate limits the path is timed under, for this occurrence,
 * their uses recorded.
 */
export function humanTraceLimits(
  context: IAutoMovieMotionHumanActionContext,
  uses: IAutoMovieMotionHumanDefault.IUse[],
): IHumanKnotTimingLimit {
  return {
    velocity: humanTraceDefaulted(context, "trace.velocity", uses),
    acceleration: humanTraceDefaulted(context, "trace.acceleration", uses),
  };
}
