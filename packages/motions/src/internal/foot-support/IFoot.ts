import type {
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IHumanStandFoot } from "./IHumanStandFoot";

/**
 * One foot of the stance: its sockets on a pose, and the foot as the entry
 * plants it or as it is placed beside the other.
 */
export interface IFoot {
  sockets: (pose: IAutoMoviePose) => IAutoMovieMotionHumanFoot.ISocket[];
  planted: (
    entry: IAutoMovieMotionHumanEntryState,
    sockets: readonly IAutoMovieMotionHumanFoot.ISocket[],
    toes: number,
  ) => IHumanStandFoot;
  placed: (
    entry: IAutoMovieMotionHumanEntryState,
    yaw: number,
    floor: number,
  ) => IHumanStandFoot;
}
