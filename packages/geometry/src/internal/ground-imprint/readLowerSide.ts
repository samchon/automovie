import type { AutoMovieGeometryGroundImprint } from "../../space/AutoMovieGeometryGroundImprint";
import { orient2d } from "../binary64/orient2d";

/**
 * Lowest height of a body over each lattice point that lies under it, by the
 * lattice numbers along x and then z. A point on the border of a triangle counts,
 * so no gap opens between two triangles.
 */
export function readLowerSide(
  surface: AutoMovieGeometryGroundImprint.ISurface,
  spacing: number,
): Map<number, Map<number, number>> {
  const { positions, indices }: AutoMovieGeometryGroundImprint.ISurface = surface;
  const lower: Map<number, Map<number, number>> = new Map();
  for (let i: number = 0; i < indices.length; i += 3) {
    const [a, b, c]: [number, number, number] = [
      indices[i]! * 3,
      indices[i + 1]! * 3,
      indices[i + 2]! * 3,
    ];
    const ax: number = positions[a]!,
      az: number = positions[a + 2]!,
      bx: number = positions[b]!,
      bz: number = positions[b + 2]!,
      cx: number = positions[c]!,
      cz: number = positions[c + 2]!;
    const area: number = orient2d(ax, az, bx, bz, cx, cz);
    // A triangle that stands upright covers no column.
    if (area === 0) continue;
    const way: number = Math.sign(area);
    const left: number = Math.ceil(Math.min(ax, bx, cx) / spacing),
      right: number = Math.floor(Math.max(ax, bx, cx) / spacing),
      near: number = Math.ceil(Math.min(az, bz, cz) / spacing),
      far: number = Math.floor(Math.max(az, bz, cz) / spacing);
    for (let x: number = left; x <= right; ++x)
      for (let z: number = near; z <= far; ++z) {
        const px: number = x * spacing,
          pz: number = z * spacing;
        // From the point itself, the two directions of an edge give the same number with opposite
        // signs, so of two triangles at an edge one always holds the point.
        const [ux, uz, vx, vz, wx, wz]: [number, number, number, number, number, number] =
          [ax - px, az - pz, bx - px, bz - pz, cx - px, cz - pz];
        const u: number = way * (vx * wz - vz * wx),
          v: number = way * (wx * uz - wz * ux),
          w: number = way * (ux * vz - uz * vx);
        const whole: number = u + v + w;
        if (u < 0 || v < 0 || w < 0 || whole === 0) continue;
        const height: number =
          (u * positions[a +
            1]! +
            v * positions[b +
            1]! +
            w * positions[c +
            1]!) /
            whole;
        const row: Map<number, number> = lower.get(x) ?? new Map();
        lower.set(x, row);
        const before: number | undefined = row.get(z);
        if (before === undefined || height < before) row.set(z, height);
      }
  }
  return lower;
}
