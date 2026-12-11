import type { AutoMovieHumanSide } from "@automovie/interface";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";


/** Report an action that needs a hand still carrying a different prop. */
export function refuseHumanOccupiedHand(
  action: string,
  side: AutoMovieHumanSide,
  prop: string,
  otherOccupied: boolean,
  since?: string,
): never {
  throw createHumanMotionAbort({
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
