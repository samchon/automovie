import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

const rotateVector = AutoMovieGeometryQuaternion.rotateVector;

export function prepareResolveHumanoidSurfaceNormal(
  frame: Pick<IAutoMovieHumanoidSurfaces.IFrame, "normal">,
): (bone: Pick<IAutoMovieResolvedBone, "worldRotation">) => IAutoMovieVector3 {
  const local: IAutoMovieVector3 = frame.normal;
  return (
    bone: Pick<IAutoMovieResolvedBone, "worldRotation">,
  ): IAutoMovieVector3 =>
    rotateVector(bone.worldRotation, local);
}
