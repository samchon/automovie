import type {
  AutoMovieHumanoidBone,
  IAutoMovieAttachment,
  IAutoMovieJointAxes,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../../../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineKinematics } from "../../../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";

/** Resolve one bone with a cached demand or bind raw forward kinematics. */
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
