import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IWalkFootEnd } from "../../internal/walk-foot-contacts/IWalkFootEnd";

/*
 * A stance as its leg holds it under a hip.
 */
export interface IWalkReachStance {
  /*
   * The foot as reached.
   */
  end: IWalkFootEnd;

  /*
   * Its contact point in the foot's frame.
   */
  contact: IAutoMovieVector3;

  /*
   * Its pitch, degrees negative heel up.
   */
  pitch: number;
}
