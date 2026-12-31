import { hypotBinary64 } from "../../binary64/binary64Operations";
import { hasTriangleArea } from "../../triangle-geometry/hasTriangleArea";

/** Largest edge components between which products of edges keep their precision. */
const LEAST: number = 1e-150;
const MOST: number = 1e150;

/**
 * Measure twice a triangle's area, zero exactly when its corners are collinear.
 *
 * A length within its own rounding is decided by the exact orientation of the
 * corners. A real area too small for binary64 returns the least positive number
 * and one too large returns Infinity.
 */
export function triangleCrossLength64(
  px: number,
  py: number,
  pz: number,
  qx: number,
  qy: number,
  qz: number,
  rx: number,
  ry: number,
  rz: number,
): number {
  let ux: number = qx - px;
  let uy: number = qy - py;
  let uz: number = qz - pz;
  let vx: number = rx - px;
  let vy: number = ry - py;
  let vz: number = rz - pz;
  const largest: number = Math.max(
    Math.abs(ux),
    Math.abs(uy),
    Math.abs(uz),
    Math.abs(vx),
    Math.abs(vy),
    Math.abs(vz),
  );
  if (largest === 0) return 0;
  const scaled: boolean = largest < LEAST || largest > MOST;
  if (scaled) {
    ux /= largest;
    uy /= largest;
    uz /= largest;
    vx /= largest;
    vy /= largest;
    vz /= largest;
  }
  const length: number = hypotBinary64(
    uy * vz - uz * vy,
    uz * vx - ux * vz,
    ux * vy - uy * vx,
  );
  const unit: number = scaled ? 1 : largest;
  // The differences, scaling, products and sums leave each component within
  // 6 EPSILON of the squared largest edge, and so the length within 11.
  // An infinite edge detects overflow of this code's own differences, not an
  // invalid input. The exact orientation still decides whether an area exists.
  const overflowed: boolean = largest === Infinity;
  if (
    (overflowed || length <= 16 * Number.EPSILON * unit * unit) &&
    !hasTriangleArea([px, py, pz, qx, qy, qz, rx, ry, rz], 0)
  )
    return 0;
  if (overflowed) return Infinity;
  return Math.max(
    Number.MIN_VALUE,
    scaled ? length * largest * largest : length,
  );
}
