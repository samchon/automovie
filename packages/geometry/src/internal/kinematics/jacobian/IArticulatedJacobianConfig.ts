import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IArticulatedJacobianVariable } from "./IArticulatedJacobianVariable";

/** Preparation inputs for an analytic articulated Jacobian reader. */
export interface IArticulatedJacobianConfig {
  readonly skeleton: IAutoMovieSkeleton;
  readonly jointAxes?: Readonly<
    Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>
  >;
  readonly restFrames?: Readonly<
    Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>
  >;
  readonly variables: readonly IArticulatedJacobianVariable[];
}
