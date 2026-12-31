import type { IAutoMovieClipFit, IAutoMovieStaging } from "@automovie/interface";

import type { IClippedWalkStance } from "./IClippedWalkStance";

/** A recorded walk that was fitted to a rig with legs of other lengths. */
export interface IClippedWalk {
  /** The fit. */
  readonly fit: IAutoMovieClipFit;

  /** The rig on level ground with all statements of the fit. */
  readonly staging: IAutoMovieStaging;

  /** Where each leg stood in the recording, by the formula. */
  readonly stances: readonly IClippedWalkStance[];
}
