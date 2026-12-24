import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieSkeletonTopology,
} from "@automovie/interface";

import * as AutoMovieGeometrySkeletonBonesOperations from "../../../operations/AutoMovieGeometrySkeletonBonesOperations";
import { preparePoseOverlay } from "../../pose-overlay/preparePoseOverlay";
import type { IPreparedPoseDemand } from "./IPreparedPoseDemand";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { indexSkeletonTopology } from "./indexSkeletonTopology";
import { preparePoseBones } from "./preparePoseBones";
import { preparePoseDemand } from "./preparePoseDemand";
import { preparePoseTuples } from "./preparePoseTuples";
import { prepareReadPoseChannels } from "./prepareReadPoseChannels";
import { prepareResolvePoseBoneDemand } from "./prepareResolvePoseBoneDemand";
import { prepareSkeletonRig } from "./prepareSkeletonRig";

const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;

/** Capture joint conventions and topology once for repeated sparse or complete pose reads. */
export function prepareSkeletonPoseResolution(
  skeleton: IAutoMovieSkeleton,
  jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
  topology: IAutoMovieSkeletonTopology = indexSkeletonTopology(skeleton),
): IAutoMovieSkeletonPoseResolution.IRig {
  const rig: IPreparedSkeletonRig = prepareSkeletonRig(
    skeleton,
    jointAxes,
    restFrames,
    topology,
  );
  const complete: IPreparedPoseDemand = preparePoseDemand(rig);
  const wholeDemand: Pick<
    IAutoMovieSkeletonPoseResolution.IBoneDemand,
    "resolve" | "map"
  > = prepareResolvePoseBoneDemand(rig, complete);
  return {
    jointAxes: rig.axes,
    // The joint names its bone, whose admission the rig prepared.
    joint: (joint: IAutoMovieJointPose): IAutoMovieQuaternion =>
      rig.joints[BONE_INDEX[joint.bone]]!.admit(
        joint.flexion,
        joint.abduction,
        joint.twist,
      ),
    prepareTuples: (
      requested?: readonly AutoMovieHumanoidBone[],
    ): ReturnType<IAutoMovieSkeletonPoseResolution.IRig["prepareTuples"]> =>
      preparePoseTuples(rig, requested),
    preparePose: (
      source: IAutoMoviePose,
      requested?: readonly AutoMovieHumanoidBone[],
    ): IAutoMovieSkeletonPoseResolution.IOverlayReader =>
      preparePoseOverlay(rig, source, requested),
    prepareBones: (
      requested: readonly AutoMovieHumanoidBone[],
    ): IAutoMovieSkeletonPoseResolution.IBoneDemand =>
      preparePoseBones(rig, requested),
    read: prepareReadPoseChannels(rig),
    resolve: wholeDemand.resolve,
    resolveMap: wholeDemand.map,
  };
}
