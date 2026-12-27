import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import type { ICarriedBases } from "./ICarriedBases";
import { prepareCarriage } from "./prepareCarriage";

/**
 * Find the ways that the bases of roots need before they can be laid.
 *
 * These are the way of each root on which its own bases lie, and the movement of each body in
 * whose frame a base states another root, where a way or a holder alone leads that body. A root
 * with bases and without any way is stated in the world and needs none.
 *
 * A way may itself be stated beside a body that bases move. It is known only when these are laid,
 * so the answer says how often to ask again. A way that cannot be found is left out with what is
 * wrong with it, and its base is then laid in the world.
 *
 * @param laid What was laid last, one entry for each body over its whole time, with additions and
 *   with its root in the world. Empty at first.
 */
export function carryBases(
  timed: ITimed,
  laid: readonly IAutoMovieResolvedPieces[] = [],
): IAutoMovieStagingResult<ICarriedBases, ICarriedBases> {
  return prepareCarriage(timed)(laid);
}
