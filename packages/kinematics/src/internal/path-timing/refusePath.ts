import type { IAutoMovieStagingResult } from "@automovie/interface";

import { timesFinding } from "./timesFinding";

/** A way that cannot be timed as it is asked, with one finding. */
export function refusePath(
  finding: Parameters<typeof timesFinding>[1],
): Extract<IAutoMovieStagingResult<never>, { readonly success: false }> {
  return {
    success: false,
    value: null,
    errors: [timesFinding("AutoMovieKinematicsPathTiming.time", finding)],
  };
}
