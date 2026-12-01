import type {
  AutoMovieHumanoidBone,
  IAutoMovieAttachment,
  IAutoMovieJointAxes,
  IAutoMoviePose,
  IAutoMoviePoseResolution,
  IAutoMovieResolvedBone,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieSkeletonTopology,
  IAutoMovieTransform,
} from "@automovie/interface";

import { prepareSkeletonPoseResolution as prepareSkeletonPoseResolutionImplementation } from "./internal/prepareSkeletonPoseResolution";
import { resolveAttachment as resolveAttachmentImplementation } from "./internal/resolveAttachment";

/** Prepared skeleton-pose readers and rigid bone attachments. */
export namespace AutoMovieEngineSkeletonPose {

  /** Prepare reusable forward-kinematics readers for one fixed skeleton. */
  export function prepareSkeletonPoseResolution(
    skeleton: IAutoMovieSkeleton,
    jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
    restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
    topology?: IAutoMovieSkeletonTopology,
  ): IAutoMovieSkeletonPoseResolution.IRig {
    return prepareSkeletonPoseResolutionImplementation.run(
      skeleton,
      jointAxes,
      restFrames,
      topology,
    );
  }

  /** Admit a complete source pose against the prepared rig. */
  export function admitPreparedSkeletonPoseSource(
    rig: IAutoMovieSkeletonPoseResolution.IRig,
    pose: IAutoMoviePose,
    operation?: IAutoMoviePoseResolution,
  ): boolean {
    return prepareSkeletonPoseResolutionImplementation.admitSource(
      rig,
      pose,
      operation,
    );
  }

  /** Return fresh rest-pose frames from a prepared rig. */
  export function preparedSkeletonRest(rig: IAutoMovieSkeletonPoseResolution.IRig): IAutoMovieResolvedBone[] {
    return prepareSkeletonPoseResolutionImplementation.rest(rig);
  }

  /** Resolve a child transform rigidly coupled to a posed parent bone. */
  export function resolveAttachment(
    parentPose: IAutoMoviePose,
    parentSkeleton: IAutoMovieSkeleton,
    attachment: IAutoMovieAttachment,
    jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
    restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
    prepared?: IAutoMovieSkeletonPoseResolution.IBoneDemand,
    resolution?: IAutoMoviePoseResolution,
  ): IAutoMovieTransform {
    return resolveAttachmentImplementation(
      parentPose,
      parentSkeleton,
      attachment,
      jointAxes,
      restFrames,
      prepared,
      resolution,
    );
  }
}
