import type { IHumanoidNeutralBounds } from "../../humanoid-body-measure/IHumanoidNeutralBounds";
import type { IHumanoidSurfaceProfile } from "../../humanoid-surfaces/IHumanoidSurfaceProfile";
import { measureHumanoidNeutralBounds } from "./measureHumanoidNeutralBounds";

/**
 * Measure each segment of a profile once, by the segment's index.
 */
export function prepareHumanoidNeutralBounds(
  profile: Pick<IHumanoidSurfaceProfile, "segments">,
): readonly IHumanoidNeutralBounds[] {
  return profile.segments.map(measureHumanoidNeutralBounds);
}
