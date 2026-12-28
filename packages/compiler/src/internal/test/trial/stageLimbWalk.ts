import { stageLimbWalk as shared } from "@automovie/config/test-inputs";
import type { IAutoMovieStaging } from "@automovie/interface";

import { turnBy } from "./turnBy";

/**
 * Three steps of the former prepareLimbFit walk. Time is in tenths so a
 * prefix and a step name one instant even at a change of support.
 */
export function stageLimbWalk(
  layout: "flat" | "marked",
  action: "walk" | "hold" | "cut" | "kick" | "plain" | "turn" | "crouch",
  order: "before" | "after" | "overlay" = "after",
): IAutoMovieStaging {
  return shared(turnBy, layout, action, order);
}
