import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
  return AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(surface.rotation),
    AutoMovieEngineVector3.subtract(point, surface.origin),
  );
}
