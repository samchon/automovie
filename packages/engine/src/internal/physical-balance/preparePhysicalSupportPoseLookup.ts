import type {
  IAutoMoviePhysicalProfile,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { indexPhysicalSupportSegments } from "./indexPhysicalSupportSegments";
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
  source: AutoMovieEnginePhysicalBalanceTypes.PoseSource,
) => AutoMovieEnginePhysicalBalanceTypes.PoseLookup {
  const indices: Readonly<Record<string, number | undefined>> =
    indexPhysicalSupportSegments(profile);
  return (
    source: AutoMovieEnginePhysicalBalanceTypes.PoseSource,
  ): AutoMovieEnginePhysicalBalanceTypes.PoseLookup => {
    if (typeof source === "function") return source;
    if (isBodies(source)) return readPhysicalSupportSegmentPose(indices, source);
    return (bone: string): IAutoMovieRigidTransform | undefined =>
      source[bone];
  };
}

/** Narrow a non-lookup source to native bodies. */
function isBodies(
  source: Exclude<
    AutoMovieEnginePhysicalBalanceTypes.PoseSource,
    AutoMovieEnginePhysicalBalanceTypes.PoseLookup
  >,
): source is readonly AutoMovieEngineXpbdBody[] {
  return Array.isArray(source);
}
