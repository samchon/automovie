import type { IAutoMovieConstructionPortLoop, IAutoMovieHumanF1 } from "@automovie/interface";

import { humanF1Assemble } from "./humanF1Assemble";

/**
 * The breast's port on the trunk's chart: each point of the breast's ring at
 * its rail carried out from the breast's path, square to it, to the
 * distance `BREAST_CHEST_MM` gives at its clock, as the trunk's chart sees
 * it; written as the armscye's loop is. Its phase is read as millimetres at
 * the ring's mean distance from the trunk's axis.
 *
 * The clocks' zero, up, is the thorax's Y made square to the path, and the
 * ring is read in the trunk's chart at the pose (`trunkChart`).
 *
 * @param side +1 for the +Z side, -1 for its twin.
 * @param placed The figure's families at a pose; absent, the reference pose.
 */
export function humanF1Mammary(
  side: 1 | -1,
  placed: IAutoMovieHumanF1.IAssembly = humanF1Assemble(),
): IAutoMovieConstructionPortLoop {
  return side > 0 ? placed.roots.breast[0] : placed.roots.breast[1];
}
