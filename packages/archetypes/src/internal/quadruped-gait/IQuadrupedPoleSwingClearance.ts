import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IQuadrupedPoleSwingCrossing } from "./IQuadrupedPoleSwingCrossing";

/**
 * A pole prepared for one limb: the pole's and terminal bar's radii summed.
 */
export interface IQuadrupedPoleSwingClearance {
  /** The pole's radius plus the bar's, metres. */
  reach: number;

  /** The reach squared, square metres. */
  reachSquared: number;

  /** The crossing of a world point against the pole's axis. */
  across: (at: IAutoMovieVector3) => IQuadrupedPoleSwingCrossing;
}
