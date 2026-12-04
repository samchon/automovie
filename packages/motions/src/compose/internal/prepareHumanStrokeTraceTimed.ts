import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanStrokeTraceTimed } from "./IHumanStrokeTraceTimed";
import { type IHumanTraceDefaulted } from "../../internal/trace-placement/IHumanTraceDefaulted";
import { type IHumanTraceLimits } from "../../internal/trace-placement/IHumanTraceLimits";
import { humanTraceLimits } from "../../internal/trace-placement/humanTraceLimits";
import { humanTracePathTime } from "../../internal/trace-timing/humanTracePathTime";
import { prepareHumanTraceDefaulted } from "../../internal/trace-placement/prepareHumanTraceDefaulted";

/*
 * A closed path timed time-optimally under the hand's rate limits (the
 * defaults keys `trace.velocity`, `trace.acceleration` and `contact.touch`,
 * as `AutoMovieMotionHumanTrace` reads them), and their uses.
 */
export function prepareHumanStrokeTraceTimed(
  context: IAutoMovieMotionHumanActionContext,
): (closed: readonly IAutoMovieVector3[]) => IHumanStrokeTraceTimed {
  const { limit, uses }: IHumanTraceLimits = humanTraceLimits(context);
  const touch: IHumanTraceDefaulted =
    prepareHumanTraceDefaulted(context)("contact.touch");
  return (closed: readonly IAutoMovieVector3[]): IHumanStrokeTraceTimed => ({
    timed: humanTracePathTime(closed, limit, touch.value),
    uses: [...uses, touch.use],
  });
}
