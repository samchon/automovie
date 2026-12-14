import type { IAutoMoviePhysicalProfile } from "@automovie/interface";

import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/AutoMovieCorePhysicalBalanceTypes";
import type { AutoMovieCoreXpbdBody } from "../../physics/AutoMovieCoreXpbdBody";
import { indexPhysicalSupportSegments } from "./indexPhysicalSupportSegments";
import { readPhysicalSupportSegmentPose } from "./readPhysicalSupportSegmentPose";

/** Read native body poses using the profile's stable segment slots. */
export function readNativePhysicalSupportPose(
  profile: IAutoMoviePhysicalProfile,
  segments: readonly AutoMovieCoreXpbdBody[],
): AutoMovieCorePhysicalBalanceTypes.PoseLookup {
  return readPhysicalSupportSegmentPose(
    indexPhysicalSupportSegments(profile),
    segments,
  );
}
