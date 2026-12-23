import { roundingBound } from "./roundingBound";

/**
 * Rounding of a coordinate that an author computed through nested frames, in
 * the unit of the reach.
 *
 * Eight frames stand between a corner and the world in a deep declaration, for
 * example corner, part, model, furniture, room, storey, building and site. Each
 * costs three products, three sums, one rounding of its own matrix entry and one
 * of its input.
 *
 * @param reach Largest absolute coordinate that entered the frames.
 */
export function nestedCoordinateRounding(reach: number): number {
  return roundingBound(64, reach);
}
