import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISockObservedSolid } from "../ISockObservedSolid";

/** The displayed foot at one posture, in the passage frame. */
export interface ISockSight {
  /** The toe's sole site. */
  front: IAutoMovieVector3;

  /** The heel's sole site. */
  back: IAutoMovieVector3;

  /** Every probe's placed solid, in probe order. */
  solids: ISockObservedSolid[];
}
