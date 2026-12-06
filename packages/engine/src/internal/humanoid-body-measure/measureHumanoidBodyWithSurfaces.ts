import type { IAutoMovieBodyMeasure, IAutoMovieHumanoidSurfaces, IAutoMoviePhysicalProfile, IAutoMovieSkeleton } from "@automovie/interface";

import { resolveHumanoidSurfaces } from "../humanoid-surfaces/resolveHumanoidSurfaces";
import { prepareHumanoidNeutralBounds } from "../kinematics/rest-geometry/prepareHumanoidNeutralBounds";
import type { IHumanoidNeutralBounds } from "./IHumanoidNeutralBounds";
import type { IMeasuredBody } from "./IMeasuredBody";
import { measureHumanoidBody } from "./measureHumanoidBody";

export function measureHumanoidBodyWithSurfaces(
  skeleton: IAutoMovieSkeleton,
  profile: IAutoMoviePhysicalProfile,
): IMeasuredBody {
  const neutral: readonly IHumanoidNeutralBounds[] =
    prepareHumanoidNeutralBounds(profile);
  const measure: IAutoMovieBodyMeasure =
    measureHumanoidBody(
      skeleton,
      profile,
      neutral,
    );
  const surfaces: IAutoMovieHumanoidSurfaces.ISurfaces =
    resolveHumanoidSurfaces(
      skeleton,
      profile,
      neutral,
    );
  return { measure, surfaces };
}
