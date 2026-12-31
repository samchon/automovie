import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";

const LEAST: number = powerOfTwo(-180);
const MOST: number = powerOfTwo(180);

/**
 * Whether plain volumes of a triangle pair stay clear of underflow and overflow.
 *
 * A volume multiplies three lengths. Within this range even its rounding
 * allowance, about 2^-46 of the cubed extent, stays a normal number.
 *
 * @param extent Largest side in metres of the box round both triangles.
 */
export function isOrdinaryCrossingExtent(extent: number): boolean {
  return extent >= LEAST && extent <= MOST;
}
