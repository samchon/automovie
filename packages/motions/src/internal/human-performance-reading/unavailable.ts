import type { IAutoMovieMotionHumanPerformance } from "@automovie/interface";

import type { ContactPoint } from "./display/ContactPoint";

/** Represent one display contact point whose geometry cannot be read. */
export function unavailable(
  reason: IAutoMovieMotionHumanPerformance.IUnavailable["reason"],
): ContactPoint {
  return { geometry: { type: "unavailable", reason } };
}
