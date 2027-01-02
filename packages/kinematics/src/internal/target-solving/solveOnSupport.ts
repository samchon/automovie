import type { IAutoMovieResolvedOrder } from "@automovie/interface";

import { solveMoment } from "./solveMoment";

/**
 * Solve the moment directly without mass-support equilibrium checks.
 */
export function solveOnSupport(
  request: Parameters<typeof solveMoment>[0],
  _separate: IAutoMovieResolvedOrder | null,
): ReturnType<typeof solveMoment> {
  return solveMoment({ ...request, masses: [] });
}
