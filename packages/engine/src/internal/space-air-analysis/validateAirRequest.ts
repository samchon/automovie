import type { IAutoMovieSpaceAirRequest } from "@automovie/interface";

import { assertAnalysisTargets } from "../analysis-run/assertAnalysisTargets";

/*
 * Check nonblank header strings, positive volume, null/nonnegative flow,
 * whole nonnegative occupancy and nonnegative carbon-dioxide inputs before
 * target admission. Throws at the first defect; nested typed-record shape is a
 * premise and derived arithmetic is not certified.
 *
 * One fixed field pass plus the shared target scan uses target-proportional
 * temporary ids and retains no request or verdict after return or throw.
 */
export function validateAirRequest(request: IAutoMovieSpaceAirRequest): void {
  for (const [label, value] of [
    ["subject", request.subject],
    ["input revision", request.inputRevision],
  ] as const)
    if (value.trim().length === 0)
      throw new Error(`a ventilation study must state a non-blank ${label}`);
  if (request.volume <= 0)
    throw new Error(
      `a ventilated space volume must be above zero, but was ${request.volume}`,
    );
  if (request.supplyFlow !== null && request.supplyFlow < 0)
    throw new Error(
      `a supply flow must be null or at or above zero, but was ${request.supplyFlow}`,
    );
  const occupants: number = request.occupants;
  if (occupants < 0 || Math.floor(occupants) !== occupants)
    throw new Error(
      `an occupancy must be a whole number at or above zero, but was ${occupants}`,
    );
  for (const key of ["occupantCarbonDioxide", "outdoorCarbonDioxide"] as const)
    if (request[key] < 0)
      throw new Error(
        `${key} must be at or above zero, but was ${request[key]}`,
      );
  assertAnalysisTargets(request.targets);
}
