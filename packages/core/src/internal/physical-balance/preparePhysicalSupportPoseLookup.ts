import type {
  IAutoMoviePhysicalProfile,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";
import { indexPhysicalSupportSegments } from "./indexPhysicalSupportSegments";
import { isPhysicalSupportPoseLookupBodies } from "./isPhysicalSupportPoseLookupBodies";
import { readPhysicalSupportSegmentPose } from "./readPhysicalSupportSegmentPose";

/**
 * Prepare the bone pose lookup of any support pose source.
 *
 * A source is a lookup, a list of native bodies in profile segment order, or
 * a record of poses by bone.
 */
export function preparePhysicalSupportPoseLookup(
  profile: IAutoMoviePhysicalProfile,
): (
  source: AutoMovieCorePhysicalBalanceTypes.PoseSource,
) => AutoMovieCorePhysicalBalanceTypes.PoseLookup {
  const indices: Readonly<Record<string, number | undefined>> =
    indexPhysicalSupportSegments(profile);
  return (
    source: AutoMovieCorePhysicalBalanceTypes.PoseSource,
  ): AutoMovieCorePhysicalBalanceTypes.PoseLookup => {
    if (typeof source === "function") return source;
    if (isPhysicalSupportPoseLookupBodies(source))
      return readPhysicalSupportSegmentPose(indices, source);
    return (bone: string): IAutoMovieRigidTransform | undefined =>
      source[bone];
  };
}
