import type { IAutoMoviePhysicalProfile } from "@automovie/interface";

import type { AutoMovieEngineKinematics } from "../../../kinematics/AutoMovieEngineKinematics";
import { measureHumanoidNeutralBounds } from "./measureHumanoidNeutralBounds";

/**
 * Measure each segment of a profile once, by the segment's index.
 */
export function prepareHumanoidNeutralBounds(
  profile: IAutoMoviePhysicalProfile,
): readonly AutoMovieEngineKinematics.IHumanoidNeutralBounds[] {
  return profile.segments.map(measureHumanoidNeutralBounds);
}
