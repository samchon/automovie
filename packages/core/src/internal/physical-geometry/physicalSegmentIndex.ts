import type { IAutoMoviePhysicalProfile } from "@automovie/interface";

/**
 * The position of a bone's segment in its profile, -1 for a bone it does not
 * declare. A list of native segments follows the profile's order.
 */
export function physicalSegmentIndex(
  profile: Pick<IAutoMoviePhysicalProfile, "segments">,
  bone: string,
): number {
  return profile.segments.findIndex((segment) => segment.bone === bone);
}
