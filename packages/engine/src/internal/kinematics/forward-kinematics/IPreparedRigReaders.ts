import type {
  IAutoMoviePose,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

/** Retain the rig's original identity and readers for ownership checks. */
export interface IPreparedRigReaders
  extends IAutoMovieSkeletonPoseResolution.IRig {
  readonly owner: IPreparedRigReaders;
  readonly admit: (pose: IAutoMoviePose) => void;
  readonly admits: IAutoMovieSkeletonPoseResolution.IRig["resolveMap"];
  readonly rests: IAutoMovieSkeletonPoseResolution.IRig["resolve"];
}
