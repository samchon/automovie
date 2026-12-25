import type { IAutoMovieVector2 } from "@automovie/interface";

import { flatDoubledArea } from "../planar-area/flatDoubledArea";
import { measureDoubledPlanarArea } from "../planar-area/measureDoubledPlanarArea";
import { planarRounding } from "../planar-area/planarRounding";
import { planarSide } from "../planar-outline/planarSide";
import { planarRingCrossingFailure } from "./planarRingCrossingFailure";
import { hypotBinary64 } from "../binary64/binary64Operations";

/**
 * Name a ring's first defect: too few corners, a repeated corner, no area, a
 * corner doubling back along its edge, or a self-crossing; null when simple.
 */
export function planarRingFailure(
  ring: readonly IAutoMovieVector2[],
  label: string,
): string | null {
  if (ring.length < 3) return `${label} needs at least three points`;
  const size: number = ring.length;
  const rounding: number = planarRounding(ring, "x", "y");
  for (let index: number = 0; index < size; ++index) {
    const point: IAutoMovieVector2 = ring[index]!;
    const next: IAutoMovieVector2 = ring[(index + 1) % size]!;
    if (hypotBinary64(next.x - point.x, next.y - point.y) <= rounding)
      return `${label}[${index}] repeats the point beside it`;
  }
  // Preserve the established procedural diagnostic order: an area-free ring
  // is rejected before topology is classified. A nonzero-area self-crossing
  // ring still reaches the explicit crossing diagnosis below.
  if (
    Math.abs(measureDoubledPlanarArea(ring)) <= flatDoubledArea(ring, "x", "y")
  )
    return `${label} encloses no area`;
  for (let index: number = 0; index < size; ++index) {
    const previous: IAutoMovieVector2 = ring[(index + size - 1) % size]!;
    const point: IAutoMovieVector2 = ring[index]!;
    const next: IAutoMovieVector2 = ring[(index + 1) % size]!;
    if (
      planarSide(previous, point, next, rounding) === 0 &&
      (point.x - previous.x) * (next.x - point.x) +
        (point.y - previous.y) * (next.y - point.y) <
        0
    )
      return `${label}[${index}] doubles back along its own edge`;
  }
  return planarRingCrossingFailure(ring, label);
}
