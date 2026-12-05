import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
    const index: number = AutoMovieEngineBoneIndex[at.bone];
    const point: IAutoMovieVector3 = at.point;
    return (bones: IAutoMovieResolvedBones): IAutoMovieVector3 => {
      const bone: IAutoMovieResolvedBone = bones[index]!;
      return AutoMovieEngineVector3.add(
        bone.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, point),
      );
    };
  }
  const frame: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.regions[at.region];
  const index: number = AutoMovieEngineBoneIndex[frame.bone];
  const surface: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint
  > = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    frame,
  );
  return (bones: IAutoMovieResolvedBones): IAutoMovieVector3 =>
    surface(bones[index]!);
}
