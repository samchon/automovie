import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISurface as IHumanSupportStepPlantsSurface } from "./ISurface";

/**
 * A world point in a surface's frame.
 * Parameter surface: The surface.
 * Parameter point: The point.
 * Returns: The point in the surface's frame.
 */
export function local(
  surface: IHumanSupportStepPlantsSurface,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieCoreQuaternion.rotateVector(
    AutoMovieCoreQuaternion.inverse(surface.rotation),
    AutoMovieCoreVector3.subtract(point, surface.origin),
  );
}
