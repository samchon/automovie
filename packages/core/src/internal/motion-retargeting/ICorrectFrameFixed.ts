import {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieSkeleton,
  type IAutoMovieRestFrame,
  type IAutoMovieSkeletonTopology,
} from "@automovie/interface";

import type { IContactEffector } from "./IContactEffector";

export interface ICorrectFrameFixed {
  effectors: readonly IContactEffector[];

  /**
   * Rig whose unchanged topology and ROM constrain correction.
   */
  skeleton: IAutoMovieSkeleton;
  topology: IAutoMovieSkeletonTopology;
  jointAxes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>;
  restFrames: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>;
}
