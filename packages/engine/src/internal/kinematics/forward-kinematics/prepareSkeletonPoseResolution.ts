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

import { AutoMovieEngineBoneIndex } from "../../../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineKinematics } from "../../../kinematics/AutoMovieEngineKinematics";
import { preparePoseOverlay } from "../../pose-overlay/preparePoseOverlay";
import type { IPreparedPoseDemand } from "./IPreparedPoseDemand";
import type { IPreparedPoseReading } from "./IPreparedPoseReading";
import type { IPreparedRigReaders } from "./IPreparedRigReaders";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import type { IPoseFrames } from "./IPoseFrames";
import { prepareAdmitPreparedJoints } from "./prepareAdmitPreparedJoints";
import { prepareComposePreparedPose } from "./prepareComposePreparedPose";
import { prepareNeutralChildDirection } from "./prepareNeutralChildDirection";
import { preparePoseBones } from "./preparePoseBones";
import { preparePoseDemand } from "./preparePoseDemand";
import { preparePoseTuples } from "./preparePoseTuples";
import { prepareReadPreparedPose } from "./prepareReadPreparedPose";
import type { IPreparedPoseBoneReaders } from "./IPreparedPoseBoneReaders";
import { prepareReadPreparedPoseBones } from "./prepareReadPreparedPoseBones";
import { prepareSkeletonRig } from "./prepareSkeletonRig";

/** Bind one captured rig to its reusable admission and frame readers. */
export function prepareSkeletonPoseResolution(
  skeleton: IAutoMovieSkeleton,
  jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
  topology: IAutoMovieSkeletonTopology = AutoMovieEngineKinematics.indexSkeletonTopology(
    skeleton,
  ),
): IAutoMovieSkeletonPoseResolution.IRig {
  const rig: IPreparedSkeletonRig = prepareSkeletonRig(
    skeleton,
    jointAxes,
    restFrames,
    topology,
  );
  const complete: IPreparedPoseDemand = preparePoseDemand(rig);
  const admitJoints: (joints: readonly IAutoMovieJointPose[]) => Float64Array =
    prepareAdmitPreparedJoints(rig);
  const readBones: IPreparedPoseBoneReaders =
    prepareReadPreparedPoseBones(rig, complete);
  const composeWhole: (
    articulations: Float64Array,
    root: IAutoMoviePose["root"],
  ) => IPoseFrames = prepareComposePreparedPose(rig);
  const readPose: (
    frames: IPoseFrames,
  ) => IPreparedPoseReading = prepareReadPreparedPose(rig);
  function resolve(pose: IAutoMoviePose): IAutoMovieResolvedBone[] {
    return readBones.list(admitJoints(pose.joints), pose.root);
  }
  function resolveMap(pose: IAutoMoviePose): IAutoMovieResolvedBones {
    return readBones.map(admitJoints(pose.joints), pose.root);
  }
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
      rig.joints[AutoMovieEngineBoneIndex[joint.bone]]!.admit(
        joint.flexion,
        joint.abduction,
        joint.twist,
      ),
    prepareTuples: (
      requested?: readonly AutoMovieHumanoidBone[],
    ): IAutoMovieSkeletonPoseResolution.ITupleReader =>
      preparePoseTuples(rig, requested),
    preparePose: (
      source: IAutoMoviePose,
      requested?: readonly AutoMovieHumanoidBone[],
    ): IAutoMovieSkeletonPoseResolution.IOverlayReader =>
      preparePoseOverlay(rig, source, requested),
    prepareBones,
    read: (
      pose: IAutoMoviePose,
    ): IAutoMovieSkeletonPoseResolution.IReading =>
      readPose(composeWhole(admitJoints(pose.joints), pose.root)),
    resolve,
    resolveMap,
    admits: resolveMap,
    admit: (pose: IAutoMoviePose): void => {
      admitJoints(pose.joints);
    },
    rests: resolve,
    demand: prepareBones,
    childDirection: (joint, child) => prepareNeutralChildDirection(rig, joint, child),
  };
  return readers;
}
