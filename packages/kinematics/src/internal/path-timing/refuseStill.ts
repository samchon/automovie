import type { IAutoMovieStagingResult } from "@automovie/interface";

import { refusePath } from "./refusePath";

/** The refusal of a way that a limit of 0 holds where it is. */
export function refuseStill(
  reason: string,
): Extract<IAutoMovieStagingResult<never>, { readonly success: false }> {
  return refusePath({
    kind: "missed",
    value: 0,
    expected: "Limits above 0 for everything that moves",
    reason,
    fix: "State a greater limit, or a way on which this curve stands still.",
  });
}
