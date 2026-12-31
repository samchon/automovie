import type { IAutoMovieMesh, IAutoMovieModel, IAutoMovieResolvedBone, IAutoMovieRigidTransform } from "@automovie/interface";

/** The rest mesh and link frames used when posing the garment support. */
export interface IPartWearer {
  readonly mesh: IAutoMovieMesh;
  readonly rest: readonly IAutoMovieResolvedBone[];
  readonly frames: Readonly<Record<string, IAutoMovieRigidTransform>>;
  readonly skin: string;
  readonly model: IAutoMovieModel;
}
