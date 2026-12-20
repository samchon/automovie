import type { AutoMovieGeometryChainFitOperations as Fit } from "../../../motion/chain/AutoMovieGeometryChainFitOperations";
import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../../operations/AutoMovieGeometryKinematicsOperations";
import { AutoMovieGeometrySkeletonBonesOperations } from "../../../operations/AutoMovieGeometrySkeletonBonesOperations";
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

import type { IPreparedPoseDemand } from "./IPreparedPoseDemand";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
const indexSkeletonTopology = SharedKinematics.indexSkeletonTopology;
import { prepareNeutralChildDirection } from "./prepareNeutralChildDirection";
import { preparePoseBones } from "./preparePoseBones";
import { preparePoseDemand } from "./preparePoseDemand";
import { preparePoseTuples } from "./preparePoseTuples";
import { prepareReadPoseChannels } from "./prepareReadPoseChannels";
import { prepareResolvePoseBoneDemand } from "./prepareResolvePoseBoneDemand";
import { prepareSkeletonRig } from "./prepareSkeletonRig";

const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;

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
  const wholeDemand: Pick<
    IAutoMovieSkeletonPoseResolution.IBoneDemand,
    "resolve" | "map"
  > = prepareResolvePoseBoneDemand(rig, complete);
  const rigRows: Int32Array = rig.rows;
  const resolve: (pose: IAutoMoviePose) => IAutoMovieResolvedBone[] =
    wholeDemand.resolve;
  const resolveMap: (pose: IAutoMoviePose) => IAutoMovieResolvedBones =
    wholeDemand.map;
  function prepareBones(
    requested: readonly AutoMovieHumanoidBone[],
  ): IAutoMovieSkeletonPoseResolution.IBoneDemand {
    return preparePoseBones(rig, requested);
  }
  const readers: Fit.IPreparedRigReaders = {
    get owner(): Fit.IPreparedRigReaders {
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
    // The rig has validated its axes. Admission alone reads and coerces every
    // authored rig joint angle in order without converting unrequested frames.
    admit: (pose: IAutoMoviePose): void => {
      const joints: readonly IAutoMovieJointPose[] = pose.joints;
      for (let i: number = 0; i < joints.length; ++i) {
        const joint: IAutoMovieJointPose = joints[i]!;
        const bone: number = BONE_INDEX[joint.bone];
        const { flexion, abduction, twist }: IAutoMovieJointPose = joint;
        if ((rigRows[bone] ?? -1) >= 0) {
          if (flexion !== null) Number(flexion);
          if (abduction !== null) Number(abduction);
          if (twist !== null) Number(twist);
        }
      }
    },
    rests: resolve,
    demand: prepareBones,
    childDirection: (joint, child) => prepareNeutralChildDirection(rig, joint, child),
  };
  return readers;
}
