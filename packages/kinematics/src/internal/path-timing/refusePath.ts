import type { IAutoMovieStagingResult } from "@automovie/interface";

import { stagedFinding } from "../staged-motion/stagedFinding";


/** A way that cannot be timed as it is asked, with one finding. */
export function refusePath(
  finding: Parameters<typeof stagedFinding>[1],
): Extract<IAutoMovieStagingResult<never>, { readonly success: false }> {
  return {
    success: false,
    value: null,
    errors: [stagedFinding("AutoMovieKinematicsPathTiming.time", finding)],
  };
}
