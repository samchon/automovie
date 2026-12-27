import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { shapeHumanLimb } from "./shapeHumanLimb";

/**
 * Section of the trunk without the muscles that lie beside the ribs.
 *
 * @param radii From the middle to the skin at whole degrees, without the breasts.
 * @param muscles Those muscles as the skin carries them.
 * @reference ANSUR 1988 (NATICK/TR-89/044), chest breadth (32): "Breast tissue and latissimus dorsi muscle tissue are NOT included in this
 *   measurement if they extend beyond the rib cage."
 */
export function bareHumanRibs(
  radii: Float64Array, place: number, muscles: readonly shapeHumanLimb.ILift[],
): Float64Array {
  if (muscles.length === 0) return radii;
  const bare: Float64Array = Float64Array.from(radii);
  for (const [{ place: at, direction, above, below, width }, height] of muscles) {
    const along: number = (place - at) / (place < at ? above : below);
    for (let i: number = 0; i < bare.length; ++i) {
      const round: number = AutoMovieGeometryMath.shortestDegrees(i - direction) / width;
      bare[i] = bare[i]! - height * AutoMovieGeometryMath.exp(-along * along - round * round);
    }
  }
  return bare;
}
