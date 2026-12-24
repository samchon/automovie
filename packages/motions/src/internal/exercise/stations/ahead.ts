import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetProportional,
} from "@automovie/interface";

import { entered } from "./entered";

/**
 * A sole ahead of where it was entered, or behind it, by leg lengths: a thigh and a shank each.
 *
 * @param side The foot.
 * @param legs Leg lengths ahead; behind when negative.
 */
export function ahead(
  side: AutoMovieHumanSide,
  legs: number,
): IAutoMovieMotionFrameTargetProportional {
  return {
    type: "proportional",
    of: entered(side),
    axes: "heading",
    z: { shares: { thigh: legs, shank: legs } },
  };
}
