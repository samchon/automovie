import type {
  IAutoMovieBodyMeasure,
  IAutoMovieHumanoidSurfaces,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalShapeHull,
  IAutoMovieSkeleton,
} from "@automovie/interface";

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
  // Strictly per-call map so shapes measured for limb radii share their face
  // hull with surface ray tracing without any cross-call state.
  const callHulls: Map<
    IAutoMoviePhysicalShapeHull,
    IAutoMoviePhysicalHullFaces.IHull
  > = new Map();
  const measure: IAutoMovieBodyMeasure =
    measureHumanoidBody(skeleton, profile, neutral, callHulls);
  const surfaces: IAutoMovieHumanoidSurfaces.ISurfaces =
    resolveHumanoidSurfaces(skeleton, profile, neutral, callHulls);
  return { measure, surfaces };
}
