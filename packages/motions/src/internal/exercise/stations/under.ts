import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetProportional,
} from "@automovie/interface";

import { entered } from "./entered";

/**
 * A sole beside the middle of the performer, level with where it was entered.
 *
 * @param side The foot.
 * @param width Distance between the two feet in widths of the shoulders.
 */
export function under(
  side: AutoMovieHumanSide,
  width: number,
): IAutoMovieMotionFrameTargetProportional {
  return {
    type: "proportional",
    of: { type: "root" },
    axes: "heading",
    x: { shares: { shoulderHalfWidth: side === "left" ? width : -width } },
    y: { from: entered(side) },
    z: { from: entered(side) },
  };
}
