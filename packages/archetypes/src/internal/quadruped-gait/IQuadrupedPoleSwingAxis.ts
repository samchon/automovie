import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IQuadrupedPoleSwingCrossing } from "./IQuadrupedPoleSwingCrossing";

/**
 * A footing pole prepared for crossing reads.
 */
export interface IQuadrupedPoleSwingAxis {
  /** The pole's radius, metres. */
  radius: number;

  /** The crossing of a world point against the pole's axis. */
  across: (at: IAutoMovieVector3) => IQuadrupedPoleSwingCrossing;
}
