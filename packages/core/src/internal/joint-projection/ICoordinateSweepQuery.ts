import type {
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IComposed } from "./IComposed";
import type { IJointProjectionClamp } from "./IJointProjectionClamp";

/*
 * What one query's lines read.
 */
export interface ICoordinateSweepQuery {
  local: IAutoMovieQuaternion;
  clamp: IJointProjectionClamp;
  composed: (joint: IAutoMovieJointPose) => IComposed;
}
