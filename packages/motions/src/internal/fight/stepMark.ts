import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
} from "@automovie/interface";

import type { FightStepDirection } from "./FightStepDirection";

/**
 * Where a sole lands this far from where it stands, seen from the stance.
 *
 * @todo Waits with `fightPlaces.stance` for a frame whose axes follow the line from
 *   the performer to a named place. Today the compiler does not resolve the axes
 *   `stance`.
 */
export function stepMark(
  side: AutoMovieHumanSide, direction: FightStepDirection, length: Readonly<Partial<Record<"shoulderHalfWidth" | "thigh" | "shank", number>>>,
): IAutoMovieMotionFrameTarget {
  const way: 1 | -1 = direction === "forward" || direction === "left" ? 1 : -1;
  const { shoulderHalfWidth = 0, thigh = 0, shank = 0 } = length;
  return {
    type: "proportional",
    of: { type: "site", site: side === "left" ? "soleLeft" : "soleRight" },
    axes: "stance",
    [direction === "forward" || direction === "back" ? "z" : "x"]: {
      shares: {
        shoulderHalfWidth: way * shoulderHalfWidth,
        thigh: way * thigh,
        shank: way * shank,
      },
    },
  };
}
