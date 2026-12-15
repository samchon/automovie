import type { IAutoMovieMotionTakeAnchor } from "@automovie/interface";

import type { AutoMovieHostMotionTake } from "../../motionTake/AutoMovieHostMotionTake";

/** An admitted edit and its selected source occurrence. */
export interface IResolvedMotionTakeCut extends AutoMovieHostMotionTake.ICutTimeline {
  /** Source address at which the requested take is replayed. */
  anchor: IAutoMovieMotionTakeAnchor;
}
