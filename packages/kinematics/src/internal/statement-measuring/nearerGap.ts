import { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";
import type { AutoMoviePhysicsClearanceReading } from "@automovie/physics";

import type { ISolidGap } from "./ISolidGap";

type Gap = ISolidGap | AutoMoviePhysicsClearanceReading.IReading;

/**
 * Break rounded ties before deciding which pair needs a derivative.
 * Compare the original projections only when the residuals leave the order open.
 */
export function nearerGap(a: Gap, b: Gap): boolean {
  if (a.distance !== b.distance) return a.distance < b.distance;
  const left = "near" in a ? a : a.reading;
  const right = "near" in b ? b : b.reading;
  const l = left?.residual;
  const r = right?.residual;
  const far = l?.far ?? ((left?.far ?? a.distance) - a.distance);
  const near = r?.near ?? ((right?.near ?? b.distance) - b.distance);
  if (far < near) return true;
  if (!left?.projection || !right?.projection || !l || !r ||
    l.near > r.far || (l.near === l.far && r.near === r.far)) return false;
  return AutoMovieGeometrySeparationOperations.compareSeparationGaps(left.projection, right.projection) < 0;
}
