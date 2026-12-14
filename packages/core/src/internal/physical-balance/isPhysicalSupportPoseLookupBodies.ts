import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/AutoMovieCorePhysicalBalanceTypes";
import type { AutoMovieCoreXpbdBody } from "../../physics/AutoMovieCoreXpbdBody";

/** Narrow a non-lookup source to native bodies. */
export function isPhysicalSupportPoseLookupBodies(
  source: Exclude<
    AutoMovieCorePhysicalBalanceTypes.PoseSource,
    AutoMovieCorePhysicalBalanceTypes.PoseLookup
  >,
): source is readonly AutoMovieCoreXpbdBody[] {
  return Array.isArray(source);
}
