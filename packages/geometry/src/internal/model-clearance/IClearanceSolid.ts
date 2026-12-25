import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISeparationCore } from "../shape-separation/ISeparationCore";

/** A convex solid that keeps a gap, where it is placed. */
export interface IClearanceSolid {
  readonly core: ISeparationCore;

  /** Least corner of its bounds, metres. */
  readonly min: IAutoMovieVector3;

  /** Greatest corner of its bounds, metres. */
  readonly max: IAutoMovieVector3;
}
