import type { IAutoMovieHeightRule, IAutoMovieHeightSurface } from "@automovie/interface";
import { prepareGroundRule } from "./prepareGroundRule";
import { prepareAnchoredHeight } from "./prepareAnchoredHeight";

/**
 * Prepare the canonical surface height at XZ, without checking footprint
 * membership.
 */
export function prepareSurfaceGround(
  surface: IAutoMovieHeightSurface,
): (x: number, z: number) => number {
  const rule: IAutoMovieHeightRule | undefined = surface.height;
  return rule === undefined
    ? prepareAnchoredHeight(surface)
    : prepareGroundRule(rule).height;
}
