import type { IAutoMoviePhysicalProfile } from "@automovie/interface";

import type { IHumanoidNeutralBounds } from "../../humanoid-body-measure/IHumanoidNeutralBounds";
import { measureHumanoidNeutralBounds } from "./measureHumanoidNeutralBounds";

/**
 * Measure each segment of a profile once, by the segment's index.
 */
export function prepareHumanoidNeutralBounds(
  profile: IAutoMoviePhysicalProfile,
): readonly IHumanoidNeutralBounds[] {
  return profile.segments.map(measureHumanoidNeutralBounds);
}
