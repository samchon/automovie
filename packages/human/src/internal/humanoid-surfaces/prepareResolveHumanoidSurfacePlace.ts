import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareResolveHumanoidSurfacePointNormal } from "./prepareResolveHumanoidSurfacePointNormal";

const rotateVector = AutoMovieGeometryQuaternion.rotateVector;

export function prepareResolveHumanoidSurfacePlace(
  frame: IAutoMovieHumanoidSurfaces.IFrame,
): (
  bone: Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">,
) => IAutoMovieHumanoidSurfaces.IPlaceResult {
  const place: (
    bone: Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">,
  ) => Omit<IAutoMovieHumanoidSurfaces.IPlaceResult, "forward"> =
    prepareResolveHumanoidSurfacePointNormal(frame);
  const forward: IAutoMovieVector3 | undefined = frame.forward;
  return (
    bone: Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">,
  ): IAutoMovieHumanoidSurfaces.IPlaceResult => {
    const placed: IAutoMovieHumanoidSurfaces.IPlaceResult = place(bone);
    if (forward !== undefined)
      placed.forward = rotateVector(
        bone.worldRotation,
        forward,
      );
    return placed;
  };
}
