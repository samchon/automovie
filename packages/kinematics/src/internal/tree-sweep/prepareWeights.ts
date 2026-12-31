import type { IAutoMovieResolvedRig } from "@automovie/interface";

import { weighLinks } from "./weighLinks";

/**
 * Weigh the links of each rig once for one owner, who lets the answers go with its own work.
 *
 * What a link without a stated mass weighs hangs on its rig alone, and an edited rig is another
 * object.
 */
export function prepareWeights(): (rig: IAutoMovieResolvedRig) => ReturnType<typeof weighLinks> {
  const known: Map<IAutoMovieResolvedRig, ReturnType<typeof weighLinks>> = new Map();
  return (rig) => {
    let weighed: ReturnType<typeof weighLinks> | undefined = known.get(rig);
    if (weighed === undefined) known.set(rig, weighed = weighLinks(rig));
    return weighed;
  };
}
