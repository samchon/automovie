import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ReachStep } from "./ReachStep";

/** Everything that moves between two frames of a rig. */
export interface IReachChain {
  /** Origin of the first frame, metres. */
  readonly from: IAutoMovieVector3;

  /** Origin of the second frame, metres. */
  readonly to: IAutoMovieVector3;

  /** The free movements in the order from the first frame to the second one. */
  readonly steps: readonly ReachStep[];

  /**
   * Radians by which both frames may be turned against each other from rest at most. A
   * coordinate that may not move counts with its own distance from rest.
   */
  readonly turn: number;
}
