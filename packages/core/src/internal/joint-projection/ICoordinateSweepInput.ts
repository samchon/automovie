import type {
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IJointProjectionClamp } from "./IJointProjectionClamp";

/*
 * One query.
 */
export interface ICoordinateSweepInput {
  /**
   * The normalized local target.
   */
  local: IAutoMovieQuaternion;

  /**
   * The target's own clinical reading.
   */
  raw: IAutoMovieJointPose;

  /**
   * The query's clamp state, whose reference is the search's start and every
   * tie's keeper.
   */
  clamp: IJointProjectionClamp;

  /**
   * Whether the caller asked for the raw composition too.
   */
  requested: boolean;
}
