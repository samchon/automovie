import type {
  AutoMovieHumanoidBone,
  IAutoMovieImplicitRegion,
  IAutoMovieJointAxes,
  IAutoMovieMeshSkin,
  IAutoMovieResolvedBone,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
} from "@automovie/interface";

/**
 * Immutable shared mesh, contact field, skeleton and job context packed into
 * `SharedArrayBuffer` views by the CLI worker host for parallel contact baking.
 */
export interface IHumanSkinContactBakeContext {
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
  readonly jobs: readonly {
    readonly joint: number;
    readonly bone: AutoMovieHumanoidBone;
    readonly pairs: readonly (readonly [number, number])[];
    readonly limit: number;
  }[];
}
