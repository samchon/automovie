/**
 * Bounded Moller-Trumbore: whether the open segment from `origin` to `target`
 * passes strictly through the triangle's interior. Every bound is strict,
 * widened inward by the caller's tolerance, so a segment ending on the surface
 * or sharing a corner passes through nothing. A determinant below 1e-15 is
 * treated as parallel and left to the coplanar test.
 */
export function segmentPiercesTriangle(
  origin: number[],
  target: number[],
  triangle: number[][],
  tolerance: number,
  acceptPoint?: (point: readonly number[]) => boolean,
): boolean {
  // Scalar arithmetic allocates no witness unless the strict predicate passes
  // and a caller actually requests point classification.
  const t0: number[] = triangle[0]!;
  const t1: number[] = triangle[1]!;
  const t2: number[] = triangle[2]!;
  const e1x: number = t1[0]! - t0[0]!;
  const e1y: number = t1[1]! - t0[1]!;
  const e1z: number = t1[2]! - t0[2]!;
  const e2x: number = t2[0]! - t0[0]!;
  const e2y: number = t2[1]! - t0[1]!;
  const e2z: number = t2[2]! - t0[2]!;
  const dx: number = target[0]! - origin[0]!;
  const dy: number = target[1]! - origin[1]!;
  const dz: number = target[2]! - origin[2]!;
  const px: number = dy * e2z - dz * e2y;
  const py: number = dz * e2x - dx * e2z;
  const pz: number = dx * e2y - dy * e2x;
  const determinant: number = e1x * px + e1y * py + e1z * pz;
  if (Math.abs(determinant) < 1e-15) return false;
  const inverse: number = 1 / determinant;
  const ox: number = origin[0]! - t0[0]!;
  const oy: number = origin[1]! - t0[1]!;
  const oz: number = origin[2]! - t0[2]!;
  const u: number = (ox * px + oy * py + oz * pz) * inverse;
  if (u <= tolerance || u >= 1 - tolerance) return false;
  const ax: number = oy * e1z - oz * e1y;
  const ay: number = oz * e1x - ox * e1z;
  const az: number = ox * e1y - oy * e1x;
  const v: number = (dx * ax + dy * ay + dz * az) * inverse;
  if (v <= tolerance || u + v >= 1 - tolerance) return false;
  const distance: number = (e2x * ax + e2y * ay + e2z * az) * inverse;
  if (distance <= tolerance || distance >= 1 - tolerance) return false;
  return (
    acceptPoint === undefined ||
    acceptPoint([
      origin[0]! + distance * dx,
      origin[1]! + distance * dy,
      origin[2]! + distance * dz,
    ])
  );
}
