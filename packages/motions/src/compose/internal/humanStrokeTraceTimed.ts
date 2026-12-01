import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IHumanTracePathTimed } from "./IHumanTracePathTimed";
import { humanTracePathTime } from "./humanTracePathTime";
import { humanTraceDefaulted } from "./humanTraceDefaulted";
import { humanTraceLimits } from "./humanTraceLimits";

/*
 * A closed path timed time-optimally under the hand's rate limits (the
 * defaults keys `trace.velocity`, `trace.acceleration` and `contact.touch`,
 * as `AutoMovieMotionHumanTrace` reads them), their uses reported.
 */
export function humanStrokeTraceTimed(
  context: IAutoMovieMotionHumanActionContext,
  closed: readonly IAutoMovieVector3[],
  uses: IAutoMovieMotionHumanDefault.IUse[] = [],
): IHumanTracePathTimed {
  return humanTracePathTime(
    closed,
    humanTraceLimits(context, uses),
    humanTraceDefaulted(context, "contact.touch", uses),
  );
}
