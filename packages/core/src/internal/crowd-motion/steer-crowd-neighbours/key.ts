import { OFFSET as STEER_CROWD_NEIGHBOURS_OFFSET } from "./OFFSET";

/**
 * One cell's integer key, unique while both coordinates lie within `OFFSET`
 * of zero; the product stays below 2^42, inside the exact integers.
 * Parameter ix: The cell's x coordinate.
 * Parameter iz: The cell's z coordinate.
 * Returns: The key.
 */
export function key(ix: number, iz: number): number {
  return (ix +
    STEER_CROWD_NEIGHBOURS_OFFSET) * (2 *
    STEER_CROWD_NEIGHBOURS_OFFSET) +
    (iz +
    STEER_CROWD_NEIGHBOURS_OFFSET);
}
