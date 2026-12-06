import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { planarCross } from "../planar-intersection/planarCross";
import { PLANAR_EPSILON } from "./PLANAR_EPSILON";
import { planarRingCrossingFailure } from "./planarRingCrossingFailure";

/**
 * Name a ring's first defect: too few corners, a repeated corner, no area, a
 * corner doubling back along its edge, or a self-crossing; null when simple.
 */
export function planarRingFailure(
  ring: readonly IAutoMoviePlanarPoint[],
  label: string,
): string | null {
  if (ring.length < 3) return `${label} needs at least three points`;
  const size: number = ring.length;
  for (let index: number = 0; index < size; ++index) {
    const point: IAutoMoviePlanarPoint = ring[index]!;
    const next: IAutoMoviePlanarPoint = ring[(index + 1) % size]!;
    if (Math.hypot(next.x - point.x, next.y - point.y) <= PLANAR_EPSILON)
      return `${label}[${index}] repeats the point beside it`;
  }
  // Preserve the established procedural diagnostic order: an area-free ring
  // is rejected before topology is classified. A nonzero-area self-crossing
  // ring still reaches the explicit crossing diagnosis below.
  if (Math.abs(measurePlanarArea(ring)) <= PLANAR_EPSILON)
    return `${label} encloses no area`;
  for (let index: number = 0; index < size; ++index) {
    const previous: IAutoMoviePlanarPoint = ring[(index + size - 1) % size]!;
    const point: IAutoMoviePlanarPoint = ring[index]!;
    const next: IAutoMoviePlanarPoint = ring[(index + 1) % size]!;
    if (
      Math.abs(planarCross(previous, point, next)) <= PLANAR_EPSILON &&
      (point.x - previous.x) * (next.x - point.x) +
        (point.y - previous.y) * (next.y - point.y) <
        0
    )
      return `${label}[${index}] doubles back along its own edge`;
  }
  return planarRingCrossingFailure(ring, label);
}
