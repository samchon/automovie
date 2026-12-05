import type { AutoMovieHumanSide } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Report an action that needs a hand still carrying a different prop. */
export function refuseHumanOccupiedHand(
  action: string,
  side: AutoMovieHumanSide,
  prop: string,
  otherOccupied: boolean,
  since?: string,
): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "hand",
    value: side,
    feasible: {
      kind: "alternatives",
      values: otherOccupied ? [] : [side === "left" ? "right" : "left"],
    },
    reason: `${action} needs the ${side} hand, which holds ${prop}${since === undefined ? "" : ` since ${since}`}`,
    fix: `put ${prop} down or hand it over first, or perform ${action} with the free hand`,
  });
}
