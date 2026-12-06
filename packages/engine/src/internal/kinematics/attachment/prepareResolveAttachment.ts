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
import { BONE_INDEX } from "../../skeleton-bones/BONE_INDEX";
import { prepareResolvePose } from "../../pose-resolution/prepareResolvePose";
import { add } from "../../vectors/vector3";
import { multiply, rotateVector } from "../../rotation/quaternion";

/** Resolve one bone with a cached demand or bind raw forward kinematics. */
export function prepareResolveAttachment(
  parentSkeleton: IAutoMovieSkeleton,
  attachment: IAutoMovieAttachment,
  jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
  prepared?: IAutoMovieSkeletonPoseResolution.IBoneDemand,
): (parentPose: IAutoMoviePose) => IAutoMovieTransform {
  const index: number = BONE_INDEX[attachment.parentBone];
  const raw:
    | ((pose: IAutoMoviePose) => IAutoMovieResolvedBone[])
    | undefined =
    prepared === undefined
      ? prepareResolvePose(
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
      translation: add(
        seat.worldPosition,
        rotateVector(
          seat.worldRotation,
          offset.translation,
        ),
      ),
      rotation: multiply(
        seat.worldRotation,
        offset.rotation,
      ),
      scale: { ...offset.scale },
    };
  };
}
