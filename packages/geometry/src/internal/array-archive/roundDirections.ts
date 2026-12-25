import { decodeDirections } from "./decodeDirections";
import { encodeDirections } from "./encodeDirections";

/**
 * Move each direction to the nearest one of a grid that an archive stores in two
 * 16-bit numbers.
 *
 * It turns by less than 1e-4 rad. A direction of any length gives one of length 1,
 * and three zeros give the third axis. Directions of the grid return unchanged.
 */
export function roundDirections(
  directions: ArrayLike<number>,
): Float32Array<ArrayBuffer> {
  return decodeDirections(encodeDirections(directions));
}
