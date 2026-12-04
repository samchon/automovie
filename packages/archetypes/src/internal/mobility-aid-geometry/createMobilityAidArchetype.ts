import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeMobilityAid } from "../../props/AutoMovieArchetypeMobilityAid";

export function createMobilityAidArchetype(
  params: AutoMovieArchetypeMobilityAid.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeMobilityAid.Affordance,
  AutoMovieArchetypeMobilityAid.Dimension
> {
  const kind: AutoMovieArchetypeMobilityAid.Kind = params.kind;

  // Saved inputs are a wider record. The selected producer checks them with its own draw.
  return AutoMovieArchetypeMobilityAid.PRODUCERS[kind](params, seed);
}
