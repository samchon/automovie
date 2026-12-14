import type {
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedChainGeometry,
  IAutoMoviePose,
  IAutoMoviePrepareChainRigConstants,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHingedCandidateModel } from "../../motion-kinematics/IHingedCandidateModel";

/**
 * What a chain fit reads of its rig and rest geometry alone, prepared before
 * any source pose: one limb prepares it once, a one-shot fit for itself.
 */
export interface IStage {
  /** Fixed swivel charts for a hinged chain. */
  candidate: IHingedCandidateModel | undefined;

  /** The fit's rig-only readers (`prepareChainRigConstants`). */
  constants: IAutoMoviePrepareChainRigConstants.IRig;

  /**
   * The swivel geometry before a root frame, only for a hinged chain with
   * known rest geometry.
   */
  swivel:
    | ((
        upper: IAutoMovieHingedChainGeometry["upper"],
      ) => IAutoMovieHingedArmSwivel.IPrepared)
    | null;

  /** The effector's frame and its ancestors' under a complete pose. */
  readSource(pose: IAutoMoviePose): IAutoMovieResolvedBones;

  /** The mid bone's frame and its ancestors' under a complete pose. */
  readReference(pose: IAutoMoviePose): IAutoMovieResolvedBones;

  /**
   * Admit a complete source pose through the rig's own reader; false where the
   * reader is not the rig's own. Absent without a prepared pose resolution.
   */
  admits: ((pose: IAutoMoviePose) => boolean) | undefined;
}
