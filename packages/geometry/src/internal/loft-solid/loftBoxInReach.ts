import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";

/**
 * Compare the closest box point with the open ball before discarding a root.
 *
 * The rounded distance and threshold are both squares, or both lengths
 * for a reach outside the normal square range. A rounded coordinate
 * difference contributes twice to a square. One product, two additions
 * and rounding the threshold cost another four roundings. Allow eight
 * epsilons including the comparison and eight units for underflow.
 */
export function loftBoxInReach(
  bounds: Float64Array, node: number, x: number, y: number, z: number,
  reach: number, threshold: number, distance: number,
): boolean {
  // An unordered length cannot establish an exterior miss.
  const ordered: boolean = distance >= 0;
  if (!ordered) return true;
  if (threshold === Infinity || distance === Infinity || threshold === 0)
    return distance <
    threshold;
  const error: number = 8 * Number.EPSILON * threshold + 8 * Number.MIN_VALUE;
  if (distance < threshold - error) return true;
  if (distance > threshold + error) return false;
  const i: number = 6 * node;
  const grid: bigint[] = finiteBinary64Grid([
    x,
    y,
    z,
    reach,
    Math.min(bounds[i + 3]!, Math.max(x, bounds[i]!)),
    Math.min(bounds[i + 4]!, Math.max(y, bounds[i + 1]!)),
    Math.min(bounds[i + 5]!, Math.max(z, bounds[i + 2]!)),
  ]);
  const dx: bigint = grid[0]! - grid[4]!;
  const dy: bigint = grid[1]! - grid[5]!;
  const dz: bigint = grid[2]! - grid[6]!;
  return dx * dx + dy * dy + dz * dz < grid[3]! * grid[3]!;
}
