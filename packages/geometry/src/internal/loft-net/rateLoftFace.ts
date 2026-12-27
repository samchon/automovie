import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/**
 * Rate the form of a face by its mean ratio, one for an even face and zero for a line.
 *
 * For a turned face use the signed area projected along the mean normal.
 * A turn towards the tangent can improve this margin without shrinking
 * the triangle. Outward faces keep their full three-dimensional area.
 *
 * @param face Place of its first vertex in the indices.
 */
export function rateLoftFace(
  indices: Uint32Array,
  positions: Float64Array,
  normals: Float64Array,
  face: number,
): number {
  const [a, b, c]: [number, number, number] = [
    3 * indices[face]!,
    3 * indices[face + 1]!,
    3 * indices[face + 2]!,
  ];
  const [ux, uy, uz] = [
    positions[b]! - positions[a]!,
    positions[b + 1]! - positions[a + 1]!,
    positions[b + 2]! - positions[a + 2]!,
  ];
  const [vx, vy, vz] = [
    positions[c]! - positions[a]!,
    positions[c + 1]! - positions[a + 1]!,
    positions[c + 2]! - positions[a + 2]!,
  ];
  const [x, y, z] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  const facing: number = x * (normals[a]! + normals[b]! + normals[c]!)
    + y * (normals[a + 1]! + normals[b + 1]! + normals[c + 1]!)
    + z * (normals[a + 2]! + normals[b + 2]! + normals[c + 2]!);
  const [wx, wy, wz] = [vx - ux, vy - uy, vz - uz];
  const edges: number = ux * ux +
    uy * uy +
    uz * uz +
    vx * vx +
    vy * vy +
    vz * vz +
    wx * wx +
    wy * wy +
    wz * wz;
  const area = facing > 0 ? hypotBinary64(x, y, z) : facing / 3;
  return 2 * Math.sqrt(3) * area / (edges || 1);
}
