import type { IAutoMovieRig } from "@automovie/interface";

import type { INumberedRig } from "./INumberedRig";
import { prepareNumberedRig } from "./prepareNumberedRig";

/**
 * Give the links, coordinates and couplings of a rig their numbers, for a reader of poses.
 *
 * It tests nothing. A link that the joints do not join to the root, and a coupling that names
 * what the rig does not have, are left out. So are a loop, a latch and a tie that binds for a
 * while or one way: what they do depends on what came before, and no single pose tells that.
 * Whoever admits the rig tells all of it.
 */
export function numberRig(rig: IAutoMovieRig): INumberedRig {
  return prepareNumberedRig(rig).rig;
}
