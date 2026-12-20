import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMoviePreparedChainPlant,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryKinematicsChains } from "../../../motion/chain/AutoMovieGeometryKinematicsChains";
import type { AutoMovieGeometryMotionKinematics } from "../../../motion/chain/AutoMovieGeometryMotionKinematics";
import type { IOrientChainEffector as IPrepareOrientChainEffectorOrientChainEffector } from "../prepare-orient-chain-effector/IOrientChainEffector";
import type { IArticulation as IPrepareChainFitArticulation } from "./IArticulation";
import type { IStage } from "./IStage";

/**
 * Fixed source request and readings; callers keep all dependencies
 * unchanged until release.
 */
export interface IWorkspace {
  /**
   * Fixed source request with actual skeleton-declared axes taking
   * precedence.
   */
  props: Omit<IAutoMovieFitChainToTargetProps, "target">;

  /**
   * Exact chain geometry and domains, or null for an inadmissible chain.
   */
  prepared: IAutoMoviePreparedChainPlant | null;

  /**
   * What the rig alone fixes, shared by every source pose of one limb.
   */
  stage: IStage;

  /**
   * The chain's articulation in the source pose, borrowed from it.
   */
  authoredJoints: IPrepareChainFitArticulation;

  /**
   * The chain's articulation in the reference pose, or the source's where no
   * reference was supplied.
   */
  referenceJoints: IPrepareChainFitArticulation;

  /**
   * The source's joints other than the chain's two, in their order.
   */
  retainedJoints: readonly IAutoMovieJointPose[];

  /**
   * One lazy preparation shared by all bend/orientation targets of this
   * source.
   */
  rig: AutoMovieGeometryMotionKinematics.IHingedChainFitRig;

  /**
   * Actually admit the unchanged complete source/root without demanding an
   * unused authored effector frame. An original immutable rig admits every
   * joint with empty FK demand. Custom and raw readers return the point
   * they had to resolve during admission for use by this same target.
   */
  admitSource(): IAutoMovieVector3 | undefined;

  /**
   * Fixed source triangle geometry, read at each target's analytic solve,
   * which owns its own reach geometry.
   */
  articulation: AutoMovieGeometryKinematicsChains.ITwoBonePrepared | null;

  /**
   * Fresh pose and joint array with the fixed source's ordered non-bend
   * prefix, then the two supplied articulations.
   */
  pose(
    upper: IAutoMovieJointPose,
    lower: IAutoMovieJointPose,
  ): IAutoMoviePose;

  /**
   * The rig's clamps of the chain's root and mid joints.
   */
  clampUpper: (joint: IAutoMovieJointPose) => IAutoMovieJointPose;
  clampLower: (joint: IAutoMovieJointPose) => IAutoMovieJointPose;

  /**
   * The orientation of a fitted pose's effector.
   */
  orient: IPrepareOrientChainEffectorOrientChainEffector;

  /**
   * The source effector's position, model metres, read after analytic target
   * admission; it admits every joint of the source.
   */
  authored(): IAutoMovieVector3;

  /**
   * The reference mid frame under the unchanged source root and non-chain
   * pose.
   */
  referenceLower(): IAutoMovieResolvedBone;
}
