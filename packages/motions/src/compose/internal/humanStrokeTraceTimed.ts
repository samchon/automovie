import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IHumanTracePathTimed } from "./IHumanTracePathTimed";
import { humanTracePathTime } from "./humanTracePathTime";
import {
  type IHumanTraceDefaulted,
  prepareHumanTraceDefaulted,
} from "./humanTraceDefaulted";
import { type IHumanTraceLimits, humanTraceLimits } from "./humanTraceLimits";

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

/*
 * A closed path timed for an occurrence.
 */
export interface IHumanStrokeTraceTimed {
  /*
   * The timed path.
   */
  timed: IHumanTracePathTimed;

  /*
   * The defaults its limits were read from.
   */
  uses: readonly IAutoMovieMotionHumanDefault.IUse[];
}
