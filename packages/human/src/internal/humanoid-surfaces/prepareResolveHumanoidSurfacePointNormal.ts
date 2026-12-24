import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieHumanSurfaces } from "../../typings/IAutoMovieHumanSurfaces";
import { prepareResolveHumanoidSurfaceNormal } from "./prepareResolveHumanoidSurfaceNormal";
import { prepareResolveHumanoidSurfacePoint } from "./prepareResolveHumanoidSurfacePoint";

export function prepareResolveHumanoidSurfacePointNormal(
  frame: IAutoMovieHumanSurfaces.IFrame,
): (
  bone: Pick<IAutoMovieRigidTransform, "position" | "rotation">,
) => Omit<IAutoMovieHumanSurfaces.IPlaceResult, "forward"> {
  const point: (
    bone: Pick<IAutoMovieRigidTransform, "position" | "rotation">,
  ) => IAutoMovieVector3 =
    prepareResolveHumanoidSurfacePoint(frame);
  const normal: (
    bone: Pick<IAutoMovieRigidTransform, "rotation">,
  ) => IAutoMovieVector3 =
    prepareResolveHumanoidSurfaceNormal(frame);
  return (
    bone: Pick<IAutoMovieRigidTransform, "position" | "rotation">,
  ): Omit<IAutoMovieHumanSurfaces.IPlaceResult, "forward"> => ({
    point: point(bone),
    normal: normal(bone),
  });
}
