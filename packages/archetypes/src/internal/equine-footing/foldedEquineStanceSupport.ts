import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IEquineBodyPoseFolded } from "../equine-body-placement/IEquineBodyPoseFolded";

/**
 * A limb folded from its release chain by a share of its turns.
 * Parameter chain: The chain at release, the trunk's frame.
 * Parameter turns: The full turns, degrees.
 * Parameter share: 0 at release to 1 fully folded.
 * Returns: The folded limb.
 */
export function foldedEquineStanceSupport(
  chain: readonly IAutoMovieVector3[],
  turns: readonly [number, number, number, number],
  share: number,
): IEquineBodyPoseFolded {
  return {
    kind: "folded",
    chain,
    turns: [
      turns[0] * share,
      turns[1] * share,
      turns[2] * share,
      turns[3] * share,
    ],
  };
}
