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

/*
 * A force site's world point on resolved bones.
 */
export function humanForceExchangeSite(
  body: Pick<IAutoMovieMotionHumanBody, "surfaces">,
  bones: IAutoMovieResolvedBones,
  at: IAutoMovieHumanForceSite,
): IAutoMovieVector3 {
  if (at.type === "bone") {
    const bone: IAutoMovieResolvedBone =
      bones[AutoMovieEngineBoneIndex[at.bone]]!;
    return AutoMovieEngineVector3.add(
      bone.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, at.point),
    );
  }
  const frame: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.regions[at.region];
  return AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePoint(
    frame,
    bones[AutoMovieEngineBoneIndex[frame.bone]]!,
  );
}
