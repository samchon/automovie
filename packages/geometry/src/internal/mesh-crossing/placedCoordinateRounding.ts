import { roundingBound } from "../scalar-arithmetic/roundingBound";

/**
 * Rounding of a vertex coordinate that a rigid placement produced, in metres.
 *
 * Three products and three sums carry a vertex into a frame, one rounding is
 * in the stored vertex and one in the matrix entry, eight in all. The reach is
 * the largest coordinate of the surface, because the terms of a sum may be as
 * large as the surface even where the sum itself is near zero.
 *
 * @param reach Largest absolute coordinate of the surface in metres.
 */
export function placedCoordinateRounding(reach: number): number {
  return roundingBound(8, reach);
}
