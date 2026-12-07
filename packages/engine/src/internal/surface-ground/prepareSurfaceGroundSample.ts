import type {
  IAutoMovieWorldGroundSample,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import { prepareGroundRule } from "./prepareGroundRule";

/**
 * Prepare the height of a world surface at XZ with its upward normal, without
 * checking footprint membership.
 */
export function prepareSurfaceGroundSample(
  surface: IAutoMovieWorldSurface,
): (x: number, z: number) => IAutoMovieWorldGroundSample {
  return prepareGroundRule(surface.height).sample;
}
