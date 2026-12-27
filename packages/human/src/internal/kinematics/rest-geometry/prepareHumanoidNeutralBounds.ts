import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

import type { IHumanoidSurfaceProfile } from "../../humanoid-surfaces/IHumanoidSurfaceProfile";
import { measureHumanoidNeutralBounds } from "./measureHumanoidNeutralBounds";

/**
 * Measure each segment of a profile once, by the segment's index.
 */
export function prepareHumanoidNeutralBounds(
  profile: Pick<IHumanoidSurfaceProfile, "segments">,
): readonly IAutoMoviePhysicalShapeBounds.IResult[] {
  return profile.segments.map(measureHumanoidNeutralBounds);
}
