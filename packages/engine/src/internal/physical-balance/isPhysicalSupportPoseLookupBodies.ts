import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/** Narrow a non-lookup source to native bodies. */
export function isPhysicalSupportPoseLookupBodies(
  source: Exclude<
    AutoMovieEnginePhysicalBalanceTypes.PoseSource,
    AutoMovieEnginePhysicalBalanceTypes.PoseLookup
  >,
): source is readonly AutoMovieEngineXpbdBody[] {
  return Array.isArray(source);
}
