import type {
  IAutoMovieImplicitRegion,
  IAutoMovieJointAxes,
  IAutoMovieMeshSkin,
  IAutoMovieResolvedBone,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IHumanContactBakeJob } from "./IHumanContactBakeJob";

/**
 * Immutable shared mesh, contact field, skeleton and job state required to
 * evaluate any hinge flexion angle independently of previous samples.
 */
export interface IHumanContactBakeContext {
  readonly positions: ArrayLike<number>;
  readonly normals: ArrayLike<number> | null;
  readonly indices: ArrayLike<number> | null;
  readonly skin: IAutoMovieMeshSkin;
  readonly regions: readonly IAutoMovieImplicitRegion[];
  readonly carriers: readonly string[];
  readonly vertexRegions: ArrayLike<number>;
  readonly clearance: number;
  readonly skeleton: IAutoMovieSkeleton;
  readonly restBones: readonly IAutoMovieResolvedBone[];
  readonly jointAxes: Partial<
    Record<string, IAutoMovieJointAxes>
  >;
  readonly restFrames: Partial<
    Record<string, IAutoMovieRestFrame>
  >;
  readonly jobs: readonly IHumanContactBakeJob[];
}
