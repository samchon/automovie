import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";
import { midpoint } from "../scalar-arithmetic/scalarArithmetic/midpoint";
import type { ISkinRestSphere } from "./ISkinRestSphere";

/**
 * Compute the AABB-centred bounding sphere of packed `[x, y, z, ...]` rest
 * vertex positions in binary64.
 */
export function prepareRestSphere(
  positions: ArrayLike<number>,
  count: number,
): ISkinRestSphere {
  if (count <= 0) {
    return { center: { x: 0, y: 0, z: 0 }, radius: 0 };
  }
  let minX: number = positions[0]!;
  let minY: number = positions[1]!;
  let minZ: number = positions[2]!;
  let maxX: number = minX;
  let maxY: number = minY;
  let maxZ: number = minZ;
  for (let v: number = 1; v < count; ++v) {
    const o: number = 3 * v;
    const x: number = positions[o]!;
    const y: number = positions[o + 1]!;
    const z: number = positions[o + 2]!;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  const cx: number = midpoint(minX, maxX);
  const cy: number = midpoint(minY, maxY);
  const cz: number = midpoint(minZ, maxZ);
  let farthest = 0;
  let extreme = 0;
  for (let v: number = 0; v < count; ++v) {
    const o: number = 3 * v;
    const dx: number = positions[o]! - cx;
    const dy: number = positions[o + 1]! - cy;
    const dz: number = positions[o + 2]! - cz;
    const sq: number = dx * dx + dy * dy + dz * dz;
    if (sq >= MINIMUM_NORMAL_BINARY64 && sq < Infinity) {
      if (sq > farthest) farthest = sq;
    } else if (dx !== 0 || dy !== 0 || dz !== 0) {
      extreme = Math.max(extreme, hypotBinary64(dx, dy, dz));
    }
  }
  return { center: { x: cx, y: cy, z: cz }, radius: Math.max(extreme, Math.sqrt(farthest)) };
}
