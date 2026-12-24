import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieHumanSurfaces } from "../../typings/IAutoMovieHumanSurfaces";

const rotateVector = AutoMovieGeometryQuaternion.rotateVector;

export function prepareResolveHumanoidSurfaceNormal(
  frame: Pick<IAutoMovieHumanSurfaces.IFrame, "normal">,
): (bone: Pick<IAutoMovieResolvedBone, "worldRotation">) => IAutoMovieVector3 {
  const local: IAutoMovieVector3 = frame.normal;
  return (
    bone: Pick<IAutoMovieResolvedBone, "worldRotation">,
  ): IAutoMovieVector3 =>
    rotateVector(bone.worldRotation, local);
}
