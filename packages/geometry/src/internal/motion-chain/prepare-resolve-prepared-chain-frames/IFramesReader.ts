import type {
  IAutoMovieChainBone,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IFrames as IPrepareResolvePreparedChainFramesFrames } from "./IFrames";

/**
 * Complete frames, a lower frame or an effector rotation after the same
 * admission of the records, whose authored order is significant: the last
 * record of each bone wins as in resolvePose.
 */
export interface IFramesReader {
  /**
   * The mid and effector frames.
   */
  frames: (
    joints: readonly IAutoMovieJointPose[],
  ) => IPrepareResolvePreparedChainFramesFrames;

  /**
   * Read only the lower frame after admitting every chain record, including
   * overwritten or otherwise unused end records, in authored order. The
   * preparation, root, non-chain pose and clinical mapping premises of the
   * complete-frame entry apply unchanged. Returns one fresh lower frame.
   */
  lower: (joints: readonly IAutoMovieJointPose[]) => IAutoMovieChainBone;

  /**
   * Read only the actual effector world rotation after the identical complete
   * chain admission and lower prefix. The same stable prepared-input premises
   * apply; no effector world position or full-frame adapter is assembled.
   */
  rotation: (joints: readonly IAutoMovieJointPose[]) => IAutoMovieQuaternion;
}
