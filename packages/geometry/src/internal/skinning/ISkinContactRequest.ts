import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieMesh,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
} from "@automovie/interface";

/** Request to prepare pure-geometry implicit skin contact & corrective bindings. */
export interface ISkinContactRequest {
  readonly mesh: IAutoMovieMesh;
  readonly skeleton: IAutoMovieSkeleton;
  readonly jointAxes?: Partial<
    Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>
  >;
  readonly restFrames?: Partial<
    Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>
  >;
}
