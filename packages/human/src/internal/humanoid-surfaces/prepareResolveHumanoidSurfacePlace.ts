import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieHumanSurfaces } from "../../typings/IAutoMovieHumanSurfaces";
import { prepareResolveHumanoidSurfacePointNormal } from "./prepareResolveHumanoidSurfacePointNormal";

const rotateVector = AutoMovieGeometryQuaternion.rotateVector;

export function prepareResolveHumanoidSurfacePlace(
  frame: IAutoMovieHumanSurfaces.IFrame,
): (
  bone: Pick<IAutoMovieRigidTransform, "position" | "rotation">,
) => IAutoMovieHumanSurfaces.IPlaceResult {
  const place: (
    bone: Pick<IAutoMovieRigidTransform, "position" | "rotation">,
  ) => Omit<IAutoMovieHumanSurfaces.IPlaceResult, "forward"> =
    prepareResolveHumanoidSurfacePointNormal(frame);
  const forward: IAutoMovieVector3 | undefined = frame.forward;
  return (
    bone: Pick<IAutoMovieRigidTransform, "position" | "rotation">,
  ): IAutoMovieHumanSurfaces.IPlaceResult => {
    const placed: IAutoMovieHumanSurfaces.IPlaceResult = place(bone);
    if (forward !== undefined)
      placed.forward = rotateVector(
        bone.rotation,
        forward,
      );
    return placed;
  };
}
