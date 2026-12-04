import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanRepeatTrace,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanStrokeTraceLoop } from "./humanStrokeTraceLoop";
import { humanTracePathLength } from "../../internal/trace-timing/humanTracePathLength";
import { prepareHumanStrokeTraceTimed } from "./prepareHumanStrokeTraceTimed";

/*
 * How long one cycle of a trace stroke takes at a pace, seconds: the
 * closed path's length over the pace, never less than its time-optimal
 * timing at the hand's rate limits.
 */
export function humanStrokeTraceCycle(
  context: IAutoMovieMotionHumanActionContext,
  stroke: IAutoMovieMotionHumanRepeatTrace,
  speed: number,
): number {
  const closed: IAutoMovieVector3[] = humanStrokeTraceLoop(context, stroke);
  return Math.max(
    humanTracePathLength(closed) / speed,
    prepareHumanStrokeTraceTimed(context)(closed).timed.end,
  );
}
