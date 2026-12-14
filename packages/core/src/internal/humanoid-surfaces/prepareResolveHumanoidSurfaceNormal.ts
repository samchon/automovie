import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector } from "../rotation/quaternion";

export function prepareResolveHumanoidSurfaceNormal(
  frame: Pick<IAutoMovieHumanoidSurfaces.IFrame, "normal">,
): (bone: Pick<IAutoMovieResolvedBone, "worldRotation">) => IAutoMovieVector3 {
  const local: IAutoMovieVector3 = frame.normal;
  return (
    bone: Pick<IAutoMovieResolvedBone, "worldRotation">,
  ): IAutoMovieVector3 =>
    rotateVector(bone.worldRotation, local);
}
