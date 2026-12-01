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

import type { IPreparedRigReaders } from "./IPreparedRigReaders";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { admitPreparedJoint } from "./admitPreparedJoint";
import { admitPreparedJoints } from "./admitPreparedJoints";
import { composePreparedPose } from "./composePreparedPose";
import { indexResolvedBones } from "./indexResolvedBones";
import { indexSkeletonTopologyKinematics } from "./indexSkeletonTopologyKinematics";
import { preparePoseBones } from "./preparePoseBones";
import { preparePoseDemand } from "./preparePoseDemand";
import { preparePoseOverlay } from "./preparePoseOverlay";
import { preparePoseTuples } from "./preparePoseTuples";
import { prepareSkeletonRig } from "./prepareSkeletonRig";
import { readJointConvention } from "./readJointConvention";
import { readPreparedPose } from "./readPreparedPose";
import { readPreparedPoseBones } from "./readPreparedPoseBones";

/*
 * Snapshot a rig's static FK prerequisites once, then resolve changing poses on
 * them. Rest translations and rotations, axis precedence, clinical bases, affine
 * frames and the reachable parent order are copied here; later edits to the
 * source rig/tables do not change this snapshot. Reprepare explicitly to adopt
 * such edits.
 *
 * Every authored joint is admitted in its original order, even an overwritten,
 * unreachable or undemanded record. A requested list limits returned bones and
 * the computed ancestor closure, preserving the full walk's relative order.
 * Omission returns all reachable bones. Root and rest scale remain ignored.
 * Every output is fresh plain data, and no reader keeps anything of a pose.
 */
export namespace prepareSkeletonPoseResolutionSkeletonPose {
  /*
   * Prepare reusable forward-kinematics readers for a fixed skeleton.
   */
  export function run(
    skeleton: IAutoMovieSkeleton,
    jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
    restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
    topology: IAutoMovieSkeletonTopology = indexSkeletonTopologyKinematics(
      skeleton,
    ),
  ): IAutoMovieSkeletonPoseResolution.IRig {
    const rig: IPreparedSkeletonRig = prepareSkeletonRig(
      skeleton,
      jointAxes,
      restFrames,
      topology,
    );
    function resolve(
      pose: IAutoMoviePose,
      requested?: readonly AutoMovieHumanoidBone[],
    ): IAutoMovieResolvedBone[] {
      const articulations: Float64Array = admitPreparedJoints(rig, pose.joints);
      return readPreparedPoseBones(
        rig,
        preparePoseDemand(rig, requested),
        articulations,
        pose.root,
      );
    }
    function resolveMap(
      pose: IAutoMoviePose,
      requested?: readonly AutoMovieHumanoidBone[],
    ): IAutoMovieResolvedBones {
      return indexResolvedBones(resolve(pose, requested));
    }
    const readers: IPreparedRigReaders = {
      jointAxes: rig.axes,
      joint: (joint: IAutoMovieJointPose): IAutoMovieQuaternion =>
        admitPreparedJoint(
          readJointConvention(rig, joint.bone),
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
      prepareBones: (
        requested: readonly AutoMovieHumanoidBone[],
      ): IAutoMovieSkeletonPoseResolution.IBoneDemand =>
        preparePoseBones(rig, requested),
      read: (pose: IAutoMoviePose): IAutoMovieSkeletonPoseResolution.IReading => {
        const articulations: Float64Array = admitPreparedJoints(
          rig,
          pose.joints,
        );
        return readPreparedPose(
          rig,
          composePreparedPose(rig, articulations, pose.root),
        );
      },
      resolve,
      resolveMap,
      admits: resolveMap,
      rests: resolve,
    };
    readers.owner = readers;
    return readers;
  }

  /*
   * Admit a complete source/root without computing unused output frames.
   *
   * Only a rig this owner prepared, with its own map reader still installed,
   * admits: an empty demand omits the frames and keeps every joint check. A
   * copied or replaced reader declines without being invoked.
   * Parameter rig: A rig prepared here.
   * Parameter pose: Complete source, with ordinary clinical degrees and root
   * placement.
   * Returns: Whether the admission ran; false requires the consumer's ordinary
   * reader fallback.
   */
  export function admitSource(
    rig: IAutoMovieSkeletonPoseResolution.IRig,
    pose: IAutoMoviePose,
  ): boolean {
    const own: IPreparedRigReaders = rig as IPreparedRigReaders;
    if (own.owner !== own || own.resolveMap !== own.admits) return false;
    own.admits(pose, []);
    return true;
  }

  /*
   * Return fresh geometric rest frames of a rig prepared here, parent first,
   * independently of public method replacement. A structural copy throws before
   * any method is invoked.
   */
  export function rest(
    rig: IAutoMovieSkeletonPoseResolution.IRig,
  ): IAutoMovieResolvedBone[] {
    const own: IPreparedRigReaders = rig as IPreparedRigReaders;
    if (own.owner !== own)
      throw new Error("Expected an engine-prepared skeleton rig");
    return own.rests({ skeleton: "", root: null, joints: [] });
  }
}
