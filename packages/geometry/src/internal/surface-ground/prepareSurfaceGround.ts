import type { IAutoMovieHeightSurface } from "@automovie/interface";

import { prepareGroundRule } from "./prepareGroundRule";

/**
 * Prepare the canonical surface height at XZ, without checking footprint
 * membership.
 */
export function prepareSurfaceGround(
  surface: IAutoMovieHeightSurface,
): (x: number, z: number) => number {
  return prepareGroundRule(surface.height).height;
}
