import type {
  IAutoMovieJointPose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IFloorBearing } from "./IFloorBearing";

/** A body at the instant between two stages of a floor route, and what bears it there. */
export interface IFloorState {
  /** Film second. */
  readonly second: number;
  readonly root: IAutoMovieRigidTransform;
  readonly joints: readonly IAutoMovieJointPose[];
  readonly bearings: readonly IFloorBearing[];
}
