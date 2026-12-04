import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IWalkFootEnd } from "../../internal/walk-foot-contacts/IWalkFootEnd";

/*
 * A foot as reached.
 */
export interface IWalkPostureReached extends IWalkFootEnd {
  /*
   * Its contact point in its own frame; none while it swings.
   */
  contact?: IAutoMovieVector3;
}
