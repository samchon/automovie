import type { IAutoMovieStagingResult } from "@automovie/interface";

import { refusePath } from "./refusePath";

/** The refusal of a duration above the greatest one between the speeds at both ends. */
export function refuseLongTime(
  duration: number,
  most: number,
): Extract<IAutoMovieStagingResult<never>, { readonly success: false }> {
  const seconds: number = Number(most.toPrecision(6));
  return refusePath({
    kind: "missed",
    value: duration,
    expected: `At most ${seconds} s`,
    reason: `Between the speeds at its ends the way takes at most ${seconds} s within the limits, and ${Number(duration.toPrecision(6))} s are stated.`,
    fix: "State a shorter time, lower speeds at the ends or a rest on the way.",
  });
}
