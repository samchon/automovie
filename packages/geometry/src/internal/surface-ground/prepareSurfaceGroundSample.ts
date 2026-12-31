import type { IAutoMovieHeightSurface } from "@automovie/interface";

import { shareGroundRules } from "../environment-runtime/shareGroundRules";
import type { IGroundRule } from "./IGroundRule";

/**
 * Prepare the height of a world surface at XZ with its upward normal, without
 * checking footprint membership.
 */
export function prepareSurfaceGroundSample(): (surface: IAutoMovieHeightSurface) => IGroundRule {
  const read = shareGroundRules();
  return (surface) => read(surface.height);
}
