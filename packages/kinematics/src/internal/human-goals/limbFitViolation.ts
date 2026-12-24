import { AutoMovieGeometryJointRomOperations as Rom } from "@automovie/geometry";

import type { prepareLimbFit } from "../human-action/prepareLimbFit";

export function limbFitViolation(
  result: ReturnType<NonNullable<ReturnType<typeof prepareLimbFit>>>,
): number {
  if (result.success) return 0;
  if (!result.value) return Infinity;
  const observation = result.value.observation;
  // Scale each miss by its physical bound. This score guides the
  // search only. The limb fit remains the admission test.
  let worst = observation.positionErrorMetres / 0.001;
  for (const point of observation.contacts)
    if (point.boundMetres !== null && point.errorMetres > point.boundMetres)
      worst =
        Math.max(worst, point.errorMetres / Math.max(Number.EPSILON, point.boundMetres));
  for (const limit of observation.limits)
    worst = Math.max(worst, limit.excessDegrees / Rom.ROM_TOLERANCE);
  return Math.max(Number.EPSILON, worst);
}
