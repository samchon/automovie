import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

const rotateVector = AutoMovieGeometryQuaternion.rotateVector;

export function prepareResolveHumanoidSurfacePoint(
  frame: IAutoMovieHumanoidSurfaces.IFrame,
): (
  bone: Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">,
) => IAutoMovieVector3 {
  const local: IAutoMovieVector3 = frame.point;
  return (
    bone: Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">,
  ): IAutoMovieVector3 => {
    const origin: IAutoMovieVector3 = bone.worldPosition;
    const placed: IAutoMovieVector3 = rotateVector(bone.worldRotation, local);
    placed.x = origin.x + placed.x;
    placed.y = origin.y + placed.y;
    placed.z = origin.z + placed.z;
    return placed;
  };
}
