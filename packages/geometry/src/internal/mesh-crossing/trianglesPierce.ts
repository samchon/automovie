import { touchesTriangleCorner } from "./touchesTriangleCorner";

/**
 * Whether any edge of either triangle strictly pierces the other.
 */
export function trianglesPierce(
  first: number[][],
  second: number[][],
  tolerance: number,
  acceptPoint?: (point: readonly number[]) => boolean,
): boolean {
  const f0: number[] = first[0]!;
  const f1: number[] = first[1]!;
  const f2: number[] = first[2]!;
  const s0: number[] = second[0]!;
  const s1: number[] = second[1]!;
  const s2: number[] = second[2]!;

  // Hoist triangle edges once instead of recomputing them across all three
  // opposite-triangle segment checks.
  const f0x: number = f0[0]!;
  const f0y: number = f0[1]!;
  const f0z: number = f0[2]!;
  const fe1x: number = f1[0]! - f0x;
  const fe1y: number = f1[1]! - f0y;
  const fe1z: number = f1[2]! - f0z;
  const fe2x: number = f2[0]! - f0x;
  const fe2y: number = f2[1]! - f0y;
  const fe2z: number = f2[2]! - f0z;

  const s0x: number = s0[0]!;
  const s0y: number = s0[1]!;
  const s0z: number = s0[2]!;
  const se1x: number = s1[0]! - s0x;
  const se1y: number = s1[1]! - s0y;
  const se1z: number = s1[2]! - s0z;
  const se2x: number = s2[0]! - s0x;
  const se2y: number = s2[1]! - s0y;
  const se2z: number = s2[2]! - s0z;

  const fTouch0: boolean = touchesTriangleCorner(f0, second);
  const fTouch1: boolean = touchesTriangleCorner(f1, second);
  const fTouch2: boolean = touchesTriangleCorner(f2, second);
  const sTouch0: boolean = touchesTriangleCorner(s0, first);
  const sTouch1: boolean = touchesTriangleCorner(s1, first);
  const sTouch2: boolean = touchesTriangleCorner(s2, first);

  if (
    !fTouch0 &&
    !fTouch1 &&
    piercesPrepared(f0, f1, s0x, s0y, s0z, se1x, se1y, se1z, se2x, se2y, se2z, tolerance, acceptPoint)
  )
    return true;
  if (
    !sTouch0 &&
    !sTouch1 &&
    piercesPrepared(s0, s1, f0x, f0y, f0z, fe1x, fe1y, fe1z, fe2x, fe2y, fe2z, tolerance, acceptPoint)
  )
    return true;
  if (
    !fTouch1 &&
    !fTouch2 &&
    piercesPrepared(f1, f2, s0x, s0y, s0z, se1x, se1y, se1z, se2x, se2y, se2z, tolerance, acceptPoint)
  )
    return true;
  if (
    !sTouch1 &&
    !sTouch2 &&
    piercesPrepared(s1, s2, f0x, f0y, f0z, fe1x, fe1y, fe1z, fe2x, fe2y, fe2z, tolerance, acceptPoint)
  )
    return true;
  if (
    !fTouch2 &&
    !fTouch0 &&
    piercesPrepared(f2, f0, s0x, s0y, s0z, se1x, se1y, se1z, se2x, se2y, se2z, tolerance, acceptPoint)
  )
    return true;
  if (
    !sTouch2 &&
    !sTouch0 &&
    piercesPrepared(s2, s0, f0x, f0y, f0z, fe1x, fe1y, fe1z, fe2x, fe2y, fe2z, tolerance, acceptPoint)
  )
    return true;
  return false;
}

function piercesPrepared(
  origin: number[],
  target: number[],
  t0x: number,
  t0y: number,
  t0z: number,
  e1x: number,
  e1y: number,
  e1z: number,
  e2x: number,
  e2y: number,
  e2z: number,
  tolerance: number,
  acceptPoint?: (point: readonly number[]) => boolean,
): boolean {
  const dx: number = target[0]! - origin[0]!;
  const dy: number = target[1]! - origin[1]!;
  const dz: number = target[2]! - origin[2]!;
  const px: number = dy * e2z - dz * e2y;
  const py: number = dz * e2x - dx * e2z;
  const pz: number = dx * e2y - dy * e2x;
  const determinant: number = e1x * px + e1y * py + e1z * pz;
  if (Math.abs(determinant) < 1e-15) return false;
  const inverse: number = 1 / determinant;
  const ox: number = origin[0]! - t0x;
  const oy: number = origin[1]! - t0y;
  const oz: number = origin[2]! - t0z;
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
