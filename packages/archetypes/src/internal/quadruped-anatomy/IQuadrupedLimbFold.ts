import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IQuadrupedLimbRange } from "./IQuadrupedLimbRange";

/** An oriented foot's limb fit once its carpus or hock fold is known. */
export interface IQuadrupedLimbFold {
  /** The reach used to choose a root for this same triangle. */
  readonly reach: IQuadrupedLimbRange;

  /** Length from the elbow or stifle to the constrained ankle target. */
  lowerLength: number;

  /** Solve from the selected root to the unchanged terminal endpoint. */
  solve: (
    root: IAutoMovieVector3,
    endpoint: IAutoMovieVector3,
  ) => IAutoMovieVector3[];

  /**
   * Non-throwing variant of `solve` for feasibility search loops: returns
   * `undefined` instead of throwing a `RangeError` when the root or target
   * lies outside the admissible triangle band.
   */
  trySolve?: (
    root: IAutoMovieVector3,
    endpoint: IAutoMovieVector3,
  ) => IAutoMovieVector3[] | undefined;
}
