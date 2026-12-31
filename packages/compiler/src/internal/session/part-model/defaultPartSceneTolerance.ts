import { AutoMovieGeometryPartTolerance } from "@automovie/geometry";
import type { IAutoMovieTolerance } from "@automovie/interface";
import { AutoMovieKinematicsCoordinateTolerance } from "@automovie/kinematics";

/** Combine the local spatial bounds of a part scene with the staging clock tolerance. */
export function defaultPartSceneTolerance(
  props: AutoMovieGeometryPartTolerance.ISpatialToleranceInput,
): IAutoMovieTolerance | null {
  return AutoMovieKinematicsCoordinateTolerance.staging(
    AutoMovieGeometryPartTolerance.measureSpatialTolerance(props),
  );
}
