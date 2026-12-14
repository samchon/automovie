import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanForceSite,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A force site's world point on resolved bones.
 */
export function prepareHumanForceExchangeSite(
  body: Pick<IAutoMovieMotionHumanBody, "surfaces">,
  at: IAutoMovieHumanForceSite,
): (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 {
  if (at.type === "bone") {
    const index: number = AutoMovieCoreBoneIndex[at.bone];
    const point: IAutoMovieVector3 = at.point;
    return (bones: IAutoMovieResolvedBones): IAutoMovieVector3 => {
      const bone: IAutoMovieResolvedBone = bones[index]!;
      return AutoMovieCoreVector3.add(
        bone.worldPosition,
        AutoMovieCoreQuaternion.rotateVector(bone.worldRotation, point),
      );
    };
  }
  const frame: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.regions[at.region];
  const index: number = AutoMovieCoreBoneIndex[frame.bone];
  const surface: ReturnType<
    typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint
  > = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    frame,
  );
  return (bones: IAutoMovieResolvedBones): IAutoMovieVector3 =>
    surface(bones[index]!);
}
