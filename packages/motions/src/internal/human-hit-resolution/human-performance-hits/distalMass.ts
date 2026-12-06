import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import type { IDistal } from "./IDistal";

/**
 * The profile's mass of a distal segment, its first record of the bone; none
 * when the profile has none.
 */
export function distalMass(
  body: IAutoMovieMotionHumanBody,
  bone: IDistal,
): number | undefined {
  return body.profile.segments.find(
    (
      segment: IAutoMovieMotionHumanBody["profile"]["segments"][number],
    ): boolean => segment.bone === bone,
  )?.mass;
}
