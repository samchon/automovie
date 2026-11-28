/*
 * Measure the signed angle between the normals of the two triangles of one
 * dihedral bend, radians in `[-pi, pi]`: zero for a flat pair, the sign
 * telling which way the pair folds. Zero when either triangle or the shared
 * edge is degenerate.
 *
 * Jolt Physics (MIT),
 * `SoftBodySharedSettings::CalculateBendConstraintConstants` and
 * `SoftBodyMotionProperties::ApplyDihedralBendConstraints`: with e = x1 -
 * x0, n1 = e x (x2 - x0) and n2 = (x3 - x0) x e, the angle is sign((n2 x n1) .
 * e) acos(n1 . n2 / (|n1| |n2|)). This takes it as atan2((n2 x n1) . e / |e|,
 * n1 . n2), the same angle without acos's loss of precision near a flat or a
 * fully folded pair. Jolt's degeneracy thresholds are kept: an edge shorter
 * than 1e-6 m, or normals whose squared lengths multiply to under 1e-24 m^8.
 * The rest angle and every sweep use this one function, so an unforced rest
 * has zero residual exactly.
 */
export function softBodyDihedralAngle(
  values: ArrayLike<number>,
  x0: number,
  x1: number,
  x2: number,
  x3: number,
): number {
  const ox: number = values[x0 * 3];
  const oy: number = values[x0 * 3 + 1];
  const oz: number = values[x0 * 3 + 2];
  const ex: number = values[x1 * 3] - ox;
  const ey: number = values[x1 * 3 + 1] - oy;
  const ez: number = values[x1 * 3 + 2] - oz;
  const length: number = Math.sqrt(ex * ex + ey * ey + ez * ez);
  if (length < 1e-6) return 0;
  const ax: number = values[x2 * 3] - ox;
  const ay: number = values[x2 * 3 + 1] - oy;
  const az: number = values[x2 * 3 + 2] - oz;
  const bx: number = values[x3 * 3] - ox;
  const by: number = values[x3 * 3 + 1] - oy;
  const bz: number = values[x3 * 3 + 2] - oz;
  // n1 = e x a, n2 = b x e.
  const n1x: number = ey * az - ez * ay;
  const n1y: number = ez * ax - ex * az;
  const n1z: number = ex * ay - ey * ax;
  const n2x: number = by * ez - bz * ey;
  const n2y: number = bz * ex - bx * ez;
  const n2z: number = bx * ey - by * ex;
  if (
    (n1x * n1x + n1y * n1y + n1z * n1z) * (n2x * n2x + n2y * n2y + n2z * n2z) <
    1e-24
  )
    return 0;
  const cx: number = n2y * n1z - n2z * n1y;
  const cy: number = n2z * n1x - n2x * n1z;
  const cz: number = n2x * n1y - n2y * n1x;
  return Math.atan2(
    (cx * ex + cy * ey + cz * ez) / length,
    n1x * n2x + n1y * n2y + n1z * n2z,
  );
}
