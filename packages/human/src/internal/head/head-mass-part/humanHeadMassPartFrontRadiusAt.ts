import type { IAutoMovieViewPart } from "@automovie/interface";

import { humanHeadMassPartFrontReading } from "./humanHeadMassPartFrontReading";

/**
 * Local transverse radius, not a footprint minimum or a measured tissue radius.
 *
 * @evidence contracts/common.md#principled-implementation Uses the native radial value and phase derivatives in the analytic planar curvature formula.
 * @evidence contracts/common.md#clear-and-simple-design Borrows frontReading's original section and inverse.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Refuses nonpositive curvature instead of returning a host-size proxy.
 * @evidence contracts/common.md#meaningful-documentation Separates local transverse curvature from complete-footprint containment.
 * @evidence contracts/performance.md#efficient-algorithms Original scalar preparation and a bounded fifty-step inversion.
 * @evidence contracts/performance.md#reuse-equivalent-work Point and curvature share one native reading.
 * @evidenceExclude contracts/performance.md#bound-retention-and-release-resources Returns one scalar with no global retention.
 */
export function humanHeadMassPartFrontRadiusAt(
  part: IAutoMovieViewPart,
  y: number,
  z: number,
): number {
  return humanHeadMassPartFrontReading(part, y, z).radius;
}
