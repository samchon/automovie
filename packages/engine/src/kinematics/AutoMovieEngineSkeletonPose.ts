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
import { AutoMovieEngineBoneIndex } from "./AutoMovieEngineBoneIndex";
import { AutoMovieEngineBoneNames } from "./AutoMovieEngineBoneNames";
import type { IPreparedPoseDemand } from "./internal/IPreparedPoseDemand";
import type { IPreparedRigReaders } from "./internal/IPreparedRigReaders";
import type { IPreparedSkeletonRig } from "./internal/IPreparedSkeletonRig";
import { prepareAdmitPreparedJoint } from "./internal/admitPreparedJoint";
import { prepareAdmitPreparedJoints } from "./internal/admitPreparedJoints";
import { prepareComposePreparedPose } from "./internal/composePreparedPose";
import type { composePoseFrames } from "./internal/composePoseFrames";
import { indexResolvedBones } from "./internal/indexResolvedBones";
import { preparePoseBones } from "./internal/preparePoseBones";
import { preparePoseDemand } from "./internal/preparePoseDemand";
import { preparePoseOverlay } from "./internal/preparePoseOverlay";
import { preparePoseTuples } from "./internal/preparePoseTuples";
import { prepareSkeletonRig } from "./internal/prepareSkeletonRig";
import { prepareReadJointConvention } from "./internal/readJointConvention";
import { prepareReadPreparedPose } from "./internal/readPreparedPose";
import { prepareReadPreparedPoseBones } from "./internal/readPreparedPoseBones";
import type { IPreparedJointConvention } from "./internal/IPreparedJointConvention";
import type { IPreparedPoseReading } from "./internal/IPreparedPoseReading";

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
    const complete: IPreparedPoseDemand = preparePoseDemand(rig);
    const admitJoints: (joints: readonly IAutoMovieJointPose[]) => Float64Array =
      prepareAdmitPreparedJoints(rig);
    const readBones: prepareReadPreparedPoseBones.IReaders =
      prepareReadPreparedPoseBones(rig, complete);
    const composeWhole: (
      articulations: Float64Array,
      root: IAutoMoviePose["root"],
    ) => composePoseFrames.IFrames = prepareComposePreparedPose(rig);
    const readPose: (
      frames: composePoseFrames.IFrames,
    ) => IPreparedPoseReading = prepareReadPreparedPose(rig);
    const conventionOf: (bone: number) => IPreparedJointConvention =
      prepareReadJointConvention(rig);
    // Each bone's admission of its clinical coordinates, by its fixed index.
    const admissions: readonly ((
      flexion: number | null,
      abduction: number | null,
      twist: number | null,
    ) => IAutoMovieQuaternion)[] = AutoMovieEngineBoneNames.map(
      (_: AutoMovieHumanoidBone, bone: number) =>
        prepareAdmitPreparedJoint(conventionOf(bone)),
    );
    function resolve(pose: IAutoMoviePose): IAutoMovieResolvedBone[] {
      return readBones.list(admitJoints(pose.joints), pose.root);
    }
    function resolveMap(pose: IAutoMoviePose): IAutoMovieResolvedBones {
      return indexResolvedBones(resolve(pose));
    }
    const readers: IPreparedRigReaders = {
      get owner(): IPreparedRigReaders {
        return readers;
      },
      jointAxes: rig.axes,
      // The joint names its bone, whose admission the rig prepared.
      joint: (joint: IAutoMovieJointPose): IAutoMovieQuaternion =>
        admissions[AutoMovieEngineBoneIndex[joint.bone]]!(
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
      ): IAutoMovieSkeletonPoseResolution.IReading =>
        readPose(composeWhole(admitJoints(pose.joints), pose.root)),
      resolve,
      resolveMap,
      admits: resolveMap,
      admit: (pose: IAutoMoviePose): void => {
        admitJoints(pose.joints);
      },
      rests: resolve,
    };
    return readers;
  }

  /**
   * Prepare the admission of a complete source/root without computing unused
   * output frames.
   *
   * Only a rig this owner prepared, with its own map reader still installed,
   * admits: it omits the frames and keeps every joint check. A copied or
   * replaced reader declines without being invoked.
   * @param rig A rig prepared here.
   * @returns The reader of a complete source, with ordinary clinical degrees and
   * root placement: whether the admission ran; false requires the consumer's
   * ordinary reader fallback.
   */
  export function prepareAdmitPreparedSkeletonPoseSource(
    rig: IAutoMovieSkeletonPoseResolution.IRig,
  ): (pose: IAutoMoviePose) => boolean {
    const own: IPreparedRigReaders = rig as IPreparedRigReaders;
    return (pose: IAutoMoviePose): boolean => {
      if (own.owner !== own || own.resolveMap !== own.admits) return false;
      own.admit(pose);
      return true;
    };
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
   * Prepare the transform of a child model's root rigidly coupled to one bone of a posed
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
   * @param parentSkeleton Rig the pose articulates.
   * @param attachment Bone to ride and the child's offset in that bone's frame.
   * @param jointAxes Per-bone clinical axes for forward kinematics.
   * @param restFrames Per-bone rest frames for reading the pose as clinical.
   * @param prepared Optional genuine fixed demand for this exact parent
   * rig/mappings and attachment bone; omission retains raw FK.
   * @returns The reader of the parent skeleton's pose.
   */
  export function prepareResolveAttachment(
    parentSkeleton: IAutoMovieSkeleton,
    attachment: IAutoMovieAttachment,
    jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
    restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
    prepared?: IAutoMovieSkeletonPoseResolution.IBoneDemand,
  ): (parentPose: IAutoMoviePose) => IAutoMovieTransform {
    const index: number = AutoMovieEngineBoneIndex[attachment.parentBone];
    const raw:
      | ((pose: IAutoMoviePose) => IAutoMovieResolvedBone[])
      | undefined =
      prepared === undefined
        ? AutoMovieEngineKinematics.prepareResolvePose(
            parentSkeleton,
            jointAxes,
            restFrames,
            undefined,
            [attachment.parentBone],
          )
        : undefined;
    const offset: IAutoMovieTransform = attachment.offset;
    return (parentPose: IAutoMoviePose): IAutoMovieTransform => {
      const seat: IAutoMovieResolvedBone | undefined =
        raw === undefined
          ? prepared!.map(parentPose)[index]
          : raw(parentPose)[0];
      if (seat === undefined)
        throw new Error(
          `resolveAttachment: parent bone "${attachment.parentBone}" is not in the skeleton`,
        );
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
    };
  }
}
