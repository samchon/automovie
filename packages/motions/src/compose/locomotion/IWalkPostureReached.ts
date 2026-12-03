import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IWalkFootEnd } from "./IWalkFootEnd";

/*
 * A foot as reached.
 */
export interface IWalkPostureReached extends IWalkFootEnd {
  /*
   * Its contact point in its own frame; none while it swings.
   */
  contact?: IAutoMovieVector3;
}
