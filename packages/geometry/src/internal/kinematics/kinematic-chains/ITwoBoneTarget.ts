import type { IAutoMovieVector3 } from "@automovie/interface";

/** One fixed target's triangle data, before any bend normal is chosen. */
export interface ITwoBoneTarget {
  /** The target point, in world metres. */
  point: IAutoMovieVector3;

  /** Unit direction from the source root to the target. */
  axis: IAutoMovieVector3;

  /** Rounding of the direction, as a share of its unit length. */
  slack: number;

  /** Two-bone lift, in degrees. */
  lift: number;
}
