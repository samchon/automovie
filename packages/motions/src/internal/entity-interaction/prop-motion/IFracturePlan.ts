import type { IAutoMovieMotionEntityPlan } from "@automovie/interface";

import type { IFracturePlacement } from "./IFracturePlacement";

/**
 * An authored replacement read on the film clock.
 */
export interface IFracturePlan {
  /** The `fracture` cue in film seconds. */
  readonly instant: Readonly<IAutoMovieMotionEntityPlan.IInstant>;

  /** Read the held replacement at or after `instant`, or null before. */
  at(t: number): IFracturePlacement | null;
}
