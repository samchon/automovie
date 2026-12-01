import type {
  IAutoMoviePose,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

/*
 * A rig as its preparation made it: `owner` is the rig itself, `admits` and
 * `rests` its own readers, so a copy of it or a replaced reader is told apart,
 * and `admit` checks a pose's joints without composing it.
 */
export interface IPreparedRigReaders
  extends IAutoMovieSkeletonPoseResolution.IRig {
  readonly owner: IPreparedRigReaders;
  readonly admit: (pose: IAutoMoviePose) => void;
  readonly admits: IAutoMovieSkeletonPoseResolution.IRig["resolveMap"];
  readonly rests: IAutoMovieSkeletonPoseResolution.IRig["resolve"];
}
