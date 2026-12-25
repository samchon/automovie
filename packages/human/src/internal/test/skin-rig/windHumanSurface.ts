import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * How often a closed surface runs round a point: one inside and zero outside. It is the
 * sum of the solid angles of the triangles over that of the whole sphere (Van Oosterom
 * and Strackee 1983).
 */
export function windHumanSurface(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  [x, y, z]: AutoMovieVector3Tuple,
): number {
  let sum: number = 0;
  for (let i: number = 0; i < indices.length; i += 3) {
    const [ax, ay, az, a] = corner(indices[i]!);
    const [bx, by, bz, b] = corner(indices[i + 1]!);
    const [cx, cy, cz, c] = corner(indices[i + 2]!);
    const volume: number = ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
    const spread: number = a * b * c + (ax * bx + ay * by + az * bz) * c +
      (bx * cx + by * cy + bz * cz) * a + (cx * ax + cy * ay + cz * az) * b;
    sum += Math.atan2(volume, spread);
  }
  return sum / (2 * Math.PI);

  function corner(v: number): [number, number, number, number] {
    const [px, py, pz] = [positions[3 * v]! - x, positions[3 * v + 1]! - y, positions[3 * v + 2]! - z];
    return [px, py, pz, Math.hypot(px, py, pz)];
  }
}
