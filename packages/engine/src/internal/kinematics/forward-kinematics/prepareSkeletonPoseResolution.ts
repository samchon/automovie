import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieSkeletonTopology,
} from "@automovie/interface";

import { preparePoseOverlay } from "../../pose-overlay/preparePoseOverlay";
import { BONE_INDEX } from "../../skeleton-bones/BONE_INDEX";
import type { IPreparedPoseDemand } from "./IPreparedPoseDemand";
import type { IPreparedRigReaders } from "./IPreparedRigReaders";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { indexSkeletonTopology } from "./indexSkeletonTopology";
import { prepareAdmitPreparedJoints } from "./prepareAdmitPreparedJoints";
import { prepareNeutralChildDirection } from "./prepareNeutralChildDirection";
import { preparePoseBones } from "./preparePoseBones";
import { preparePoseDemand } from "./preparePoseDemand";
import { preparePoseTuples } from "./preparePoseTuples";
import { prepareReadPoseChannels } from "./prepareReadPoseChannels";
import { prepareResolvePoseBoneDemand } from "./prepareResolvePoseBoneDemand";
import { prepareSkeletonRig } from "./prepareSkeletonRig";

/** Bind one captured rig to its reusable admission and frame readers. */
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
  // The rig has validated its axes. Admission alone reads every authored
  // field in order without converting a joint whose frame nobody requests.
  const admitJoints: ReturnType<typeof prepareAdmitPreparedJoints> =
    prepareAdmitPreparedJoints(rig, []);
  const wholeDemand: Pick<
    IAutoMovieSkeletonPoseResolution.IBoneDemand,
    "resolve" | "map"
  > = prepareResolvePoseBoneDemand(rig, complete);
  const empty: Float64Array = new Float64Array(0);
  const resolve: (pose: IAutoMoviePose) => IAutoMovieResolvedBone[] =
    wholeDemand.resolve;
  const resolveMap: (pose: IAutoMoviePose) => IAutoMovieResolvedBones =
    wholeDemand.map;
  function prepareBones(
    requested: readonly AutoMovieHumanoidBone[],
  ): IAutoMovieSkeletonPoseResolution.IBoneDemand {
    return preparePoseBones(rig, requested);
  }
  const readers: IPreparedRigReaders = {
    get owner(): IPreparedRigReaders {
      return readers;
    },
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
    prepareBones,
    read: prepareReadPoseChannels(rig),
    resolve,
    resolveMap,
    admits: resolveMap,
    admit: (pose: IAutoMoviePose): void => {
      admitJoints(pose.joints, empty);
    },
    rests: resolve,
    demand: prepareBones,
    childDirection: (joint, child) => prepareNeutralChildDirection(rig, joint, child),
  };
  return readers;
}
