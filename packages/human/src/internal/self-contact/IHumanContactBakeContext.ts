import type {
  AutoMovieHumanoidBone,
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
 * evaluate any hinge flexion angle independently on a main or worker thread.
 */
export interface IHumanContactBakeContext {
  readonly positions: ArrayLike<number>;
  readonly normals: ArrayLike<number> | null;
  readonly indices: ArrayLike<number> | null;
  readonly skin: IAutoMovieMeshSkin;
  readonly regions: readonly IAutoMovieImplicitRegion[];
  readonly carriers: readonly AutoMovieHumanoidBone[];
  readonly vertexRegions: ArrayLike<number>;
  readonly clearance: number;
  readonly skeleton: IAutoMovieSkeleton;
  readonly restBones: readonly IAutoMovieResolvedBone[];
  readonly jointAxes: Partial<
    Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>
  >;
  readonly restFrames: Partial<
    Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>
  >;
  readonly jobs: readonly IHumanContactBakeJob[];
}
