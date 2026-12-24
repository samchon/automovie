import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetProportional,
} from "@automovie/interface";

import { entered } from "./entered";

/** A sole out to its own side of where it was entered, by leg lengths. */
export function aside(
  side: AutoMovieHumanSide,
  legs: number,
): IAutoMovieMotionFrameTargetProportional {
  const out: number = side === "left" ? legs : -legs;
  return {
    type: "proportional",
    of: entered(side),
    axes: "heading",
    x: { shares: { thigh: out, shank: out } },
  };
}
