import type { IAutoMovieMotionHumanDefault } from "@automovie/interface";

import type { IHumanTracePathTimed } from "../../internal/trace-timing/IHumanTracePathTimed";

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
