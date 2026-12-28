import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { IRigWeight } from "./IRigWeight";
import { weighRig } from "./weighRig";

/** Share a rig's costs across solves of one declaration, starting with its first unknown. */
export function rigWeights(): Pick<ReadonlyMap<IAutoMovieResolvedRig, IRigWeight>, "get"> {
  const known = new Map<IAutoMovieResolvedRig, IRigWeight>();
  return {
    get(rig) {
      let cost = known.get(rig);
      if (!cost) {
        cost = weighRig(rig);
        known.set(rig, cost);
      }
      return cost;
    },
  };
}
