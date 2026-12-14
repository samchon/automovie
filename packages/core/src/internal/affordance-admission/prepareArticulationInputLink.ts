import type { IAutoMovieAffordance } from "@automovie/interface";

import type { IArticulationInputLink } from "./IArticulationInputLink";
import { affordanceTravelRange } from "./affordanceTravelRange";
import { prepareAffordanceLeadingTravel } from "./prepareAffordanceLeadingTravel";

/**
 * Prepare one chain link: its legal range, its leader and, for an explicitly
 * reversible coupling to a known leader, the coupling's inverse.
 */
export function prepareArticulationInputLink(
  at: IAutoMovieAffordance,
  byId: ReadonlyMap<string, IAutoMovieAffordance>,
): IArticulationInputLink {
  const follows: IAutoMovieAffordance["follows"] = at.follows;
  const leader: IAutoMovieAffordance | undefined =
    follows === undefined ? undefined : byId.get(follows.id);
  return {
    id: at.id,
    range: affordanceTravelRange(at),
    leader: follows?.id,
    inverse:
      follows?.reversible !== true || leader === undefined
        ? undefined
        : prepareAffordanceLeadingTravel(follows, affordanceTravelRange(leader)),
  };
}
