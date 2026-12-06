import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeMobilityAid } from "../../props/AutoMovieArchetypeMobilityAid";
import { caneMobilityAidConstruction } from "./caneMobilityAidConstruction";
import { infusionStandMobilityAidConstruction } from "./infusionStandMobilityAidConstruction";
import { walkerMobilityAidConstruction } from "./walkerMobilityAidConstruction";

/**
 * Replay a saved mobilityAid variant with the original dimensions, identifier
 * and model choices.
 */
export function createMobilityAidArchetype(
  params: AutoMovieArchetypeMobilityAid.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeMobilityAid.Affordance,
  AutoMovieArchetypeMobilityAid.Dimension
> {
  // Saved inputs are a wider record. The selected construction checks them with its own draw.
  if (params.kind === "cane") return caneMobilityAidConstruction(params, seed);
  if (params.kind === "walker")
    return walkerMobilityAidConstruction(params, seed);
  return infusionStandMobilityAidConstruction(params, seed);
}
