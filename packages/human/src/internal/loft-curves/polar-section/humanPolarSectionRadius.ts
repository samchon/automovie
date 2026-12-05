import type { IAutoMovieHumanPolarSection } from "@automovie/interface";

/**
 * Farthest crossing of a ray from a point with a closed polygon.
 *
 * @param polygon Polygon `[x, z]`.
 * @param origin Ray origin.
 * @param angle Ray direction, the polar angle from +x toward +z.
 * @returns Distance along the ray, 0 when it meets nothing.
 */
export function humanPolarSectionRadius(
  polygon: IAutoMovieHumanPolarSection.RadiusPolygon,
  origin: IAutoMovieHumanPolarSection.RadiusOrigin,
  angle: number,
): number {
  const dx: number = Math.cos(angle);
  const dz: number = Math.sin(angle);
  let best: number = 0;
  for (let i: number = 0; i < polygon.length; i++) {
    const a: readonly [number, number] = polygon[i]!;
    const b: readonly [number, number] = polygon[(i + 1) % polygon.length]!;
    const ex: number = b[0] - a[0];
    const ez: number = b[1] - a[1];
    const det: number = ez * dx - ex * dz;
    if (Math.abs(det) < 1e-12) continue;
    const sx: number = a[0] - origin[0];
    const sz: number = a[1] - origin[1];
    const t: number = (ez * sx - ex * sz) / det;
    const u: number = (dz * sx - dx * sz) / det;
    if (t > best && u >= 0 && u < 1) best = t;
  }
  return best;
}
