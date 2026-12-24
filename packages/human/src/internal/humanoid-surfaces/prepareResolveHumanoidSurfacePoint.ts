import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieHumanSurfaces } from "../../typings/IAutoMovieHumanSurfaces";

const rotateVector = AutoMovieGeometryQuaternion.rotateVector;

export function prepareResolveHumanoidSurfacePoint(
  frame: IAutoMovieHumanSurfaces.IFrame,
): (
  bone: Pick<IAutoMovieRigidTransform, "position" | "rotation">,
) => IAutoMovieVector3 {
  const local: IAutoMovieVector3 = frame.point;
  return (
    bone: Pick<IAutoMovieRigidTransform, "position" | "rotation">,
  ): IAutoMovieVector3 => {
    const origin: IAutoMovieVector3 = bone.position;
    const placed: IAutoMovieVector3 = rotateVector(bone.rotation, local);
    placed.x = origin.x + placed.x;
    placed.y = origin.y + placed.y;
    placed.z = origin.z + placed.z;
    return placed;
  };
}
