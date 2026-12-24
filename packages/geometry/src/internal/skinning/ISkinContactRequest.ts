import type {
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
    Record<string, IAutoMovieJointAxes>
  >;
  readonly restFrames?: Partial<
    Record<string, IAutoMovieRestFrame>
  >;
}
