import type { IAutoMovieJointPose, IAutoMovieQuaternion } from "@automovie/interface";
import type { IJointProjectionClamp } from "./IJointProjectionClamp";
import type { IComposed } from "./IComposed";

/*
 * What one query's lines read.
 */
export interface ICoordinateSweepQuery {
  local: IAutoMovieQuaternion;
  clamp: IJointProjectionClamp;
  composed: (joint: IAutoMovieJointPose) => IComposed;
}
