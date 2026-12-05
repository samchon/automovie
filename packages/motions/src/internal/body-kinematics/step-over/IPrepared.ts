import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

import type { ITrackSource as IStepOverTrackSource } from "./ITrackSource";

/** The crossing law and its native source, prepared only for fitted tracks. */
export interface IPrepared extends IAutoMovieMotionHumanActionPlan {
  /** Bind a lead clearance fit for this instance of authored curve placement. */
  prepareTrackSource(): IStepOverTrackSource;
}
