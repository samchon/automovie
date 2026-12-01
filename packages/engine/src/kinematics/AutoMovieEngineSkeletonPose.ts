import type {
  AutoMovieHumanoidBone,
  IAutoMovieAttachment,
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
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineKinematics } from "./AutoMovieEngineKinematics";
import type { IPreparedRigReaders } from "./internal/IPreparedRigReaders";
import type { IPreparedSkeletonRig } from "./internal/IPreparedSkeletonRig";
import { admitPreparedJoint } from "./internal/admitPreparedJoint";
import { admitPreparedJoints } from "./internal/admitPreparedJoints";
import { composePreparedPose } from "./internal/composePreparedPose";
import { indexResolvedBones } from "./internal/indexResolvedBones";
import { preparePoseBones } from "./internal/preparePoseBones";
import { preparePoseDemand } from "./internal/preparePoseDemand";
import { preparePoseOverlay } from "./internal/preparePoseOverlay";
import { preparePoseTuples } from "./internal/preparePoseTuples";
import { prepareSkeletonRig } from "./internal/prepareSkeletonRig";
import { readJointConvention } from "./internal/readJointConvention";
import { readPreparedPose } from "./internal/readPreparedPose";
import { readPreparedPoseBones } from "./internal/readPreparedPoseBones";

/** Prepared skeleton-pose readers and rigid bone attachments. */
export namespace AutoMovieEngineSkeletonPose {

  /**
   * Prepare reusable forward-kinematics readers for a fixed skeleton.
   */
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
      read: (
        pose: IAutoMoviePose,
      ): IAutoMovieSkeletonPoseResolution.IReading => {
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

  /**
   * Admit a complete source/root without computing unused output frames.
   *
   * Only a rig this owner prepared, with its own map reader still installed,
   * admits: an empty demand omits the frames and keeps every joint check. A
   * copied or replaced reader declines without being invoked.
   * @param rig A rig prepared here.
   * @param pose Complete source, with ordinary clinical degrees and root
   * placement.
   * @returns Whether the admission ran; false requires the consumer's ordinary
   * reader fallback.
   */
  export function admitPreparedSkeletonPoseSource(
    rig: IAutoMovieSkeletonPoseResolution.IRig,
    pose: IAutoMoviePose,
  ): boolean {
    const own: IPreparedRigReaders = rig as IPreparedRigReaders;
    if (own.owner !== own || own.resolveMap !== own.admits) return false;
    own.admits(pose, []);
    return true;
  }

  /**
   * Return fresh geometric rest frames of a rig prepared here, parent first,
   * independently of public method replacement. A structural copy throws before
   * any method is invoked.
   */
  export function preparedSkeletonRest(
    rig: IAutoMovieSkeletonPoseResolution.IRig,
  ): IAutoMovieResolvedBone[] {
    const own: IPreparedRigReaders = rig as IPreparedRigReaders;
    if (own.owner !== own)
      throw new Error("Expected an engine-prepared skeleton rig");
    return own.rests({ skeleton: "", root: null, joints: [] });
  }

  /**
   * The transform of a child model's root rigidly coupled to one bone of a posed
   * parent skeleton, in the parent skeleton's model space: a rider on a horse, a
   * sword in a hand, a passenger in a cart.
   *
   * The parent pose is resolved by forward kinematics (resolvePose) and
   * the attachment offset is composed into the bone's frame:
   *
   * - `translation = boneWorldPos + boneWorldRot · offset.translation`
   * - `rotation = boneWorldRot ∘ offset.rotation`
   * - `scale = offset.scale`, copied
   *
   * The child follows both where the bone is and how it is turned, as a physics
   * fixed joint carries one body on another. Feed the result to the child as its
   * root each frame.
   *
   * Throws when the bone is not among the resolved bones, because it is not
   * declared or not reachable from a root: a mis-wired attachment is a defect,
   * not a frame to skip. `jointAxes` and `restFrames` must match the renderer's
   * pose path, or the child rides a different pose than the visible parent.
   * @param parentPose Pose of the parent skeleton.
   * @param parentSkeleton Rig the pose articulates.
   * @param attachment Bone to ride and the child's offset in that bone's frame.
   * @param jointAxes Per-bone clinical axes for forward kinematics.
   * @param restFrames Per-bone rest frames for reading the pose as clinical.
   * @param prepared Optional genuine fixed demand for this exact parent
   * rig/mappings and attachment bone; omission retains raw full FK.
   */
  export function resolveAttachment(
    parentPose: IAutoMoviePose,
    parentSkeleton: IAutoMovieSkeleton,
    attachment: IAutoMovieAttachment,
    jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
    restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
    prepared?: IAutoMovieSkeletonPoseResolution.IBoneDemand,
  ): IAutoMovieTransform {
    const frames: IAutoMovieResolvedBone[] =
      prepared === undefined
        ? AutoMovieEngineKinematics.resolvePose(
            parentPose,
            parentSkeleton,
            jointAxes,
            restFrames,
            undefined,
          )
        : prepared.resolve(parentPose);
    let seat: IAutoMovieResolvedBone | undefined;
    const count: number = frames.length;
    for (let index: number = 0; index < count; ++index) {
      const bone: IAutoMovieResolvedBone = frames[index]!;
      if (bone.bone === attachment.parentBone) {
        seat = bone;
        break;
      }
    }
    if (seat === undefined)
      throw new Error(
        `resolveAttachment: parent bone "${attachment.parentBone}" is not in the skeleton`,
      );

    const offset: IAutoMovieTransform = attachment.offset;
    return {
      translation: AutoMovieEngineVector3.add(
        seat.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(
          seat.worldRotation,
          offset.translation,
        ),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(
        seat.worldRotation,
        offset.rotation,
      ),
      scale: { ...offset.scale },
    };
  }
}
