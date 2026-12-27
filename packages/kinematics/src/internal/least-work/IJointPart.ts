import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IJointStretch } from "./IJointStretch";

/** A time between two knots of some coordinates of one body. */
export interface IJointPart extends IAutoMovieMotionInterval {
  /** Read their cubics over it, once for all who ask. */
  readonly read: () => IJointStretch;
}
