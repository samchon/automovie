import type { IAutoMovieMotionHumanContactWindow, IAutoMovieVector3 } from "@automovie/interface";

import type { Foot as HumanContactWindowFoot } from "./Foot";

/**
 * A plan's feet timed and locked by their toe path.
 */
export interface IContacts {
  /**
   * The plan's windows, the feet's timed by their path.
   */
  windows: IAutoMovieMotionHumanContactWindow[];

  /**
   * Each foot's lock offset from its animated toe at every sample of `RATE`,
   * world metres.
   */
  offsets: Readonly<Record<HumanContactWindowFoot, readonly IAutoMovieVector3[]>>;
}
