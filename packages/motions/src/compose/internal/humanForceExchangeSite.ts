import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanForceSite,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * A force site's world point on resolved bones.
 */
export function humanForceExchangeSite(
  body: Pick<IAutoMovieMotionHumanBody, "surfaces">,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  at: IAutoMovieHumanForceSite,
): IAutoMovieVector3 {
  if (at.type === "bone") {
    const bone: IAutoMovieResolvedBone = bones.get(at.bone)!;
    return AutoMovieEngineVector3.add(
      bone.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, at.point),
    );
  }
  const frame: IAutoMovieMotionHumanBody["surfaces"]["regions"][typeof at.region] =
    body.surfaces.regions[at.region];
  return AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePoint(
    frame,
    bones.get(frame.bone)!,
  );
}
