import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Greatest missing forward distance to a sphere over the triangle's
 * complete frontal projection, mm. Negative means clear. Relative to
 * the sphere centre the deficit is sqrt(R²-y²-z²)-x, a concave function.
 * Its maximum lies on an edge or where the tangent plane is parallel to
 * the triangle. Outside the projected disc there is no constraint.
 */
export function humanOrbitalTriangleDeficit(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
  c: AutoMovieVector3Tuple,
  radius: number,
): number {
  const by: number = b[1] - a[1];
  const bz: number = b[2] - a[2];
  const cy: number = c[1] - a[1];
  const cz: number = c[2] - a[2];
  const area: number = by * cz - bz * cy;
  if (area !== 0) {
    const bx: number = b[0] - a[0];
    const cx: number = c[0] - a[0];
    const slopeY: number = (bx * cz - cx * bz) / area;
    const slopeZ: number = (by * cx - cy * bx) / area;
    const scale: number = Math.hypot(1, slopeY, slopeZ);
    const y: number = -radius * slopeY / scale - a[1];
    const z: number = -radius * slopeZ / scale - a[2];
    const u: number = (y * cz - z * cy) / area;
    const v: number = (by * z - bz * y) / area;
    if (u >= 0 && v >= 0 && u + v <= 1)
      return radius * scale - a[0] + slopeY * a[1] + slopeZ * a[2];
  }
  return Math.max(edge(a, b), edge(b, c), edge(c, a));

  function edge(p: AutoMovieVector3Tuple, q: AutoMovieVector3Tuple): number {
    const dx: number = q[0] - p[0];
    const dy: number = q[1] - p[1];
    const dz: number = q[2] - p[2];
    const length: number = Math.hypot(dy, dz);
    if (length === 0) {
      const depth: number = radius ** 2 - p[1] ** 2 - p[2] ** 2;
      return depth < 0 ? -Infinity : Math.sqrt(depth) - Math.min(p[0], q[0]);
    }
    const off: number = (p[1] * dz - p[2] * dy) / length;
    const span: number = radius ** 2 - off ** 2;
    if (span < 0) return -Infinity;
    const centre: number = -(p[1] * dy + p[2] * dz) / length;
    const at: number = centre - Math.sqrt(span) * dx / Math.hypot(dx, length);
    const distance: number = Math.max(0, Math.min(at, length));
    const depth: number = span - (distance - centre) ** 2;
    return depth < 0
      ? -Infinity
      : Math.sqrt(depth) - p[0] - dx * distance / length;
  }
}
