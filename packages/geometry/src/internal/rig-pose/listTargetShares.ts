import type { IAutoMovieModelOutput } from "@automovie/interface";

import type { INumberedRig } from "./INumberedRig";
import type { ITargetShare } from "./ITargetShare";
import { prepareTargetShares } from "./prepareTargetShares";

/**
 * List what the channels of a rig add to each morph target of one mesh.
 *
 * A channel moves the targets that the model states for it. One without any output moves the
 * target of its own name. The names are equal, or else they differ in the case of their letters
 * alone.
 *
 * @param names The targets of the mesh.
 * @param outputs What the model states of its channels.
 */
export function listTargetShares(
  names: readonly string[],
  { coordinates }: Pick<INumberedRig, "coordinates">,
  outputs: readonly Pick<IAutoMovieModelOutput, "channel" | "factor" | "to">[] = [],
): readonly (readonly ITargetShare[])[] {
  if (names.length === 0) return [];
  return prepareTargetShares({ coordinates }, outputs)(names);
}
