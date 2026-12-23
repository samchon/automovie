import { NESTED_COORDINATE_OPERATIONS } from "./NESTED_COORDINATE_OPERATIONS";
import { roundingBound } from "./roundingBound";

/**
 * Rounding of a coordinate that an author computed through nested frames, in
 * the unit of the reach.
 *
 * @param reach Largest absolute coordinate that entered the frames.
 */
export function nestedCoordinateRounding(reach: number): number {
  return roundingBound(NESTED_COORDINATE_OPERATIONS, reach);
}
