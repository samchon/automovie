import type {
  AutoMovieHumanoidBone,
  IAutoMoviePose,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import type { NeutralChildDirection } from "./prepareNeutralChildDirection";

/** Retain the rig's original identity and readers for ownership checks. */
export interface IPreparedRigReaders
  extends IAutoMovieSkeletonPoseResolution.IRig {
  readonly owner: IPreparedRigReaders;
  readonly admit: (pose: IAutoMoviePose) => void;
  readonly admits: IAutoMovieSkeletonPoseResolution.IRig["resolveMap"];
  readonly rests: IAutoMovieSkeletonPoseResolution.IRig["resolve"];
  readonly demand: IAutoMovieSkeletonPoseResolution.IRig["prepareBones"];
  readonly childDirection: (
    joint: AutoMovieHumanoidBone,
    child: AutoMovieHumanoidBone,
  ) => NeutralChildDirection | undefined;
}
