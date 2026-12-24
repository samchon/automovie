import type {
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieHumanSurfaces } from "../../typings/IAutoMovieHumanSurfaces";
import { prepareResolveHumanoidSurfaceNormal } from "./prepareResolveHumanoidSurfaceNormal";
import { prepareResolveHumanoidSurfacePoint } from "./prepareResolveHumanoidSurfacePoint";

export function prepareResolveHumanoidSurfacePointNormal(
  frame: IAutoMovieHumanSurfaces.IFrame,
): (
  bone: Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">,
) => Omit<IAutoMovieHumanSurfaces.IPlaceResult, "forward"> {
  const point: (
    bone: Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">,
  ) => IAutoMovieVector3 =
    prepareResolveHumanoidSurfacePoint(frame);
  const normal: (
    bone: Pick<IAutoMovieResolvedBone, "worldRotation">,
  ) => IAutoMovieVector3 =
    prepareResolveHumanoidSurfaceNormal(frame);
  return (
    bone: Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">,
  ): Omit<IAutoMovieHumanSurfaces.IPlaceResult, "forward"> => ({
    point: point(bone),
    normal: normal(bone),
  });
}
