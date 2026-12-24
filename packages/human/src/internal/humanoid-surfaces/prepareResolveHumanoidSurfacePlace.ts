import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieHumanSurfaces } from "../../typings/IAutoMovieHumanSurfaces";
import { prepareResolveHumanoidSurfacePointNormal } from "./prepareResolveHumanoidSurfacePointNormal";

const rotateVector = AutoMovieGeometryQuaternion.rotateVector;

export function prepareResolveHumanoidSurfacePlace(
  frame: IAutoMovieHumanSurfaces.IFrame,
): (
  bone: Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">,
) => IAutoMovieHumanSurfaces.IPlaceResult {
  const place: (
    bone: Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">,
  ) => Omit<IAutoMovieHumanSurfaces.IPlaceResult, "forward"> =
    prepareResolveHumanoidSurfacePointNormal(frame);
  const forward: IAutoMovieVector3 | undefined = frame.forward;
  return (
    bone: Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">,
  ): IAutoMovieHumanSurfaces.IPlaceResult => {
    const placed: IAutoMovieHumanSurfaces.IPlaceResult = place(bone);
    if (forward !== undefined)
      placed.forward = rotateVector(
        bone.worldRotation,
        forward,
      );
    return placed;
  };
}
