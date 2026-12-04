import type {
  AutoMovieHumanoidBone,
  IAutoMovieAttachment,
  IAutoMovieJointAxes,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieSkeletonTopology,
  IAutoMovieTransform,
} from "@automovie/interface";

import { prepareResolveAttachment as prepareAttachmentReader } from "../internal/kinematics/attachment/prepareResolveAttachment";
import { prepareAdmitPreparedSkeletonPoseSource as prepareSourceAdmission } from "../internal/kinematics/forward-kinematics/prepareAdmitPreparedSkeletonPoseSource";
import { prepareSkeletonPoseResolution as prepareRigReaders } from "../internal/kinematics/forward-kinematics/prepareSkeletonPoseResolution";
import { preparedSkeletonRest as readPreparedRest } from "../internal/kinematics/forward-kinematics/preparedSkeletonRest";

/** Prepared skeleton-pose readers and rigid bone attachments. */
export namespace AutoMovieEngineSkeletonPose {
  /** Prepare reusable forward-kinematics readers for a fixed skeleton. */
  export function prepareSkeletonPoseResolution(
    skeleton: IAutoMovieSkeleton,
    jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
    restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
    topology: IAutoMovieSkeletonTopology | undefined = undefined,
  ): IAutoMovieSkeletonPoseResolution.IRig {
    return prepareRigReaders(skeleton, jointAxes, restFrames, topology);
  }

  /**
   * Prepare joint admission without composing unused frames.
   *
   * A copied rig or a replaced map reader returns false, so the consumer can
   * use its ordinary reader.
   */
  export function prepareAdmitPreparedSkeletonPoseSource(
    rig: IAutoMovieSkeletonPoseResolution.IRig,
  ): (pose: IAutoMoviePose) => boolean {
    return prepareSourceAdmission(rig);
  }

  /**
   * Return fresh geometric rest frames, parent first.
   *
   * @throws If the rig is a structural copy or comes from another owner.
   */
  export function preparedSkeletonRest(
    rig: IAutoMovieSkeletonPoseResolution.IRig,
  ): IAutoMovieResolvedBone[] {
    return readPreparedRest(rig);
  }

  /**
   * Read the child root in the attached bone's world frame.
   *
   * Use the renderer's clinical mappings. A supplied demand must cover the
   * attachment bone on the same rig with the same mappings.
   *
   * @throws If the parent bone cannot be resolved.
   */
  export function prepareResolveAttachment(
    parentSkeleton: IAutoMovieSkeleton,
    attachment: IAutoMovieAttachment,
    jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
    restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
    prepared?: IAutoMovieSkeletonPoseResolution.IBoneDemand,
  ): (parentPose: IAutoMoviePose) => IAutoMovieTransform {
    return prepareAttachmentReader(
      parentSkeleton,
      attachment,
      jointAxes,
      restFrames,
      prepared,
    );
  }
}
