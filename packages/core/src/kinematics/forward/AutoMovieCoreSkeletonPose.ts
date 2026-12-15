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

import { prepareResolveAttachment as prepareAttachmentReader } from "../../internal/kinematics/attachment/prepareResolveAttachment";
import type { NeutralChildDirection } from "../../internal/kinematics/forward-kinematics/NeutralChildDirection";
import { prepareAdmitPreparedSkeletonPoseSource as prepareSourceAdmission } from "../../internal/kinematics/forward-kinematics/prepareAdmitPreparedSkeletonPoseSource";
import { prepareRigNeutralChildDirection as prepareOwnChildDirection } from "../../internal/kinematics/forward-kinematics/prepareRigNeutralChildDirection";
import { prepareSkeletonPoseResolution as prepareRigReaders } from "../../internal/kinematics/forward-kinematics/prepareSkeletonPoseResolution";
import { preparedSkeletonRest as readPreparedRest } from "../../internal/kinematics/forward-kinematics/preparedSkeletonRest";

/** Prepared skeleton-pose readers and rigid bone attachments. */
export namespace AutoMovieCoreSkeletonPose {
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
   *
   * @param rig A rig prepared here.
   * @returns The reader of a complete source, with ordinary clinical degrees and
   * root placement: whether the admission ran; false requires the consumer's
   * ordinary reader fallback.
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
   * Bind a world displacement from a joint to its direct child at neutral.
   *
   * Supply only the parent's clinical angles. The remaining joints and the
   * root stay unposed. The result preserves the subtraction of the two world
   * origins. A copied rig, a replaced reader, or an unsupported link returns
   * `undefined` so the caller may use its ordinary posed reader.
   *
   * @param rig The engine-prepared skeleton pose readers.
   * @param joint The single joint that articulates.
   * @param child Its directly attached child bone.
   * @returns A reader of the displacement in metres when the link is supported.
   */
  export function prepareNeutralChildDirection(
    rig: IAutoMovieSkeletonPoseResolution.IRig,
    joint: AutoMovieHumanoidBone,
    child: AutoMovieHumanoidBone,
  ): NeutralChildDirection | undefined {
    return prepareOwnChildDirection(rig, joint, child);
  }

  /**
   * Read the child root in the attached bone's world frame.
   *
   * Use the renderer's clinical mappings. A supplied demand must cover the
   * attachment bone on the same rig with the same mappings.
   *
   * @param parentSkeleton Rig the pose articulates.
   * @param attachment Bone to ride and the child's offset in that bone's frame.
   * @param jointAxes Per-bone clinical axes for forward kinematics.
   * @param restFrames Per-bone rest frames for reading the pose as clinical.
   * @param prepared Optional genuine fixed demand for this exact parent
   * rig/mappings and attachment bone; omission retains raw FK.
   * @throws If the parent bone cannot be resolved.
   * @returns The reader of the parent skeleton's pose.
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
