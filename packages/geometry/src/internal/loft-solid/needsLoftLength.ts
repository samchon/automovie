import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";

// Three components below this magnitude still have a finite sum of squares.
const SAFE: number = powerOfTwo(511);

/** Use lengths when a square cannot retain the ordering against the limit. */
export function needsLoftLength(
  bounds: Float64Array,
  x: number,
  y: number,
  z: number,
  reach: number,
  square: number,
): boolean {
  // Detect overflow of the squared reach.
  if (square !== Infinity) return square < MINIMUM_NORMAL_BINARY64 && reach > 0;
  if (reach < Infinity) return true;
  // An unbounded query still needs a finite witness. Check the farthest
  // corner only in this case.
  return (
    x - bounds[0]! >= SAFE || bounds[3]! - x >= SAFE ||
    y - bounds[1]! >= SAFE || bounds[4]! - y >= SAFE ||
    z - bounds[2]! >= SAFE || bounds[5]! - z >= SAFE
  );
}
