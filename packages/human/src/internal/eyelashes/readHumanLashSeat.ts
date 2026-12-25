import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLashRoot } from "./IHumanLashRoot";

/**
 * Read where a lash leaves the skin.
 *
 * @param positions Skin positions, three per vertex, metres.
 * @param root The lash's place on the skin.
 */
export function readHumanLashSeat(
  positions: ArrayLike<number>,
  { corners: [a, b, c], weights: [wa, wb, wc] }: Pick<IHumanLashRoot, "corners" | "weights">,
): AutoMovieVector3Tuple {
  return [
    wa * positions[3 * a]! + wb * positions[3 * b]! + wc * positions[3 * c]!,
    wa * positions[3 * a + 1]! + wb * positions[3 * b + 1]! + wc * positions[3 * c + 1]!,
    wa * positions[3 * a + 2]! + wb * positions[3 * b + 2]! + wc * positions[3 * c + 2]!,
  ];
}
