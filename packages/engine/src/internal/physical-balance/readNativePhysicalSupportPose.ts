import type { IAutoMoviePhysicalProfile } from "@automovie/interface";

import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { indexPhysicalSupportSegments } from "./indexPhysicalSupportSegments";
import { readPhysicalSupportSegmentPose } from "./readPhysicalSupportSegmentPose";

/** Read native body poses using the profile's stable segment slots. */
export function readNativePhysicalSupportPose(
  profile: IAutoMoviePhysicalProfile,
  segments: readonly AutoMovieEngineXpbdBody[],
): AutoMovieEnginePhysicalBalanceTypes.PoseLookup {
  return readPhysicalSupportSegmentPose(
    indexPhysicalSupportSegments(profile),
    segments,
  );
}
