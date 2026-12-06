import type { IAutoMovieAffordanceArticulation } from "@automovie/interface";

import type { IArticulationInputLink } from "./IArticulationInputLink";
import { articulationReference } from "./articulationReference";

/**
 * Prepare an input's walk up its chain: check each link's range, then invert
 * a reversible coupling to its leader until the independent articulation.
 */
export function prepareArticulationInputPath(
  path: readonly IArticulationInputLink[],
  id: string,
): (value: number) => IAutoMovieAffordanceArticulation.IInput {
  return (value: number): IAutoMovieAffordanceArticulation.IInput => {
    let travel: number = value;
    for (const at of path) {
      const { minimum, maximum } = at.range;
      if (
        (minimum !== null && travel < minimum) ||
        (maximum !== null && travel > maximum)
      )
        return { success: false, kind: "range", id: at.id, travel };
      if (at.leader === undefined) return { success: true, id: at.id, travel };
      if (at.inverse === undefined)
        return {
          success: false,
          kind: "follower",
          id: at.id,
          travel,
          leader: at.leader,
        };
      const leading: number | null = at.inverse(travel);
      if (leading === null)
        return {
          success: false,
          kind: "inverse",
          id: at.id,
          travel,
          leader: at.leader,
        };
      travel = leading;
    }
    return articulationReference(id, value);
  };
}
