import type { IAutoMoviePhysicalProfile } from "@automovie/interface";
import { measureHumanoidNeutralBounds } from "./measureHumanoidNeutralBounds";
import type { IHumanoidNeutralBounds } from "../../humanoid-body-measure/IHumanoidNeutralBounds";

/**
 * Measure each segment of a profile once, by the segment's index.
 */
export function prepareHumanoidNeutralBounds(
  profile: IAutoMoviePhysicalProfile,
): readonly IHumanoidNeutralBounds[] {
  return profile.segments.map(measureHumanoidNeutralBounds);
}
