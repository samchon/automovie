import type { IAutoMovieMotionHumanPerformance } from "@automovie/interface";

import type { IHumanGroupEndpoint } from "./IHumanGroupEndpoint";

/** A declared group contact with both endpoints resolved. */
export interface IHumanGroupEdge extends IAutoMovieMotionHumanPerformance.IGroupContact {
  /** First resolved endpoint. */
  a: IHumanGroupEndpoint;

  /** Second resolved endpoint. */
  b: IHumanGroupEndpoint;
}
