import type {
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IWarpCarry } from "./IWarpCarry";

/** The body carried by a root warp at one second. */
export interface IWarpRootSample {
  /** What the warp adds. */
  carry: IWarpCarry;

  /** The root's world frame after the warp. */
  root: IAutoMovieRigidTransform;

  /** The joint angles after the warp; absent when no limb is carried. */
  pose?: IAutoMoviePose;

  /** The world frames of the carried limbs before the warp. */
  bones?: IAutoMovieResolvedBones;
}
