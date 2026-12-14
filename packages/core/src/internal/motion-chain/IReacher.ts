import type {
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGoal } from "./IGoal";
import type { ILink } from "./ILink";
import type { ISegment } from "./ISegment";

/**
 * A reach's chain and point, as each solver reads them.
 */
export interface IReacher {
  links: readonly ILink[];
  segments: readonly ISegment[];
  total: number;
  tipPoint: (frame: IAutoMovieRigidTransform) => IAutoMovieVector3;
  tipOffset: (rotation: IAutoMovieQuaternion) => IAutoMovieVector3;

  /** Every link's world frame under the given articulations, root to tip. */
  frames: (
    goal: IGoal,
    rotations: readonly IAutoMovieQuaternion[],
  ) => IAutoMovieRigidTransform[];

  /** The joints' origins and the reached point: one more point than links. */
  joints: (placed: readonly IAutoMovieRigidTransform[]) => IAutoMovieVector3[];

  /** Degrees between the tip's world attitude and an asked one. */
  turn: (
    goal: IGoal,
    rotations: readonly IAutoMovieQuaternion[],
    rotation: IAutoMovieQuaternion,
  ) => number;

  /** The result of leaving the posture so far as it is. */
  unchanged: (
    goal: IGoal,
    rotations: IAutoMovieQuaternion[],
  ) => IAutoMovieMotionChain.IReachResult;
}
