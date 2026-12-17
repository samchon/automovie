import { pointLineSquaredDistance } from "./pointLineSquaredDistance";

/**
 * Squared distance between the segments `x[0..5]` and `x[6..11]`.
 *
 * Port of IPC Toolkit `edge_edge_distance_type`, its parallel case and the
 * distances they select (MIT, commit
 * 3a040dd2062cdbf06ca916b76843f6bc2ccd7c22, `src/ipc/distance/
 * distance_type.cpp` and `edge_edge.cpp`), a robust form of the segment
 * closest points of geomalgorithms.com. Segments whose squared sine falls
 * below 2.5e-16, about one binary64 epsilon, count as parallel and measure
 * between an endpoint and the other segment's line.
 */
export function edgeEdgeSquaredDistance(x: ArrayLike<number>): number {
  const ux: number = x[3]! - x[0]!;
  const uy: number = x[4]! - x[1]!;
  const uz: number = x[5]! - x[2]!;
  const vx: number = x[9]! - x[6]!;
  const vy: number = x[10]! - x[7]!;
  const vz: number = x[11]! - x[8]!;
  const wx: number = x[0]! - x[6]!;
  const wy: number = x[1]! - x[7]!;
  const wz: number = x[2]! - x[8]!;
  const a: number = ux * ux + uy * uy + uz * uz;
  const b: number = ux * vx + uy * vy + uz * vz;
  const c: number = vx * vx + vy * vy + vz * vz;
  const d: number = ux * wx + uy * wy + uz * wz;
  const e: number = vx * wx + vy * wy + vz * wz;
  if (a === 0 && c === 0) return wx * wx + wy * wy + wz * wz;
  if (a === 0) return pointLineSquaredDistance(x, 0, 6, 9);
  if (c === 0) return pointLineSquaredDistance(x, 6, 0, 3);
  const nx: number = uy * vz - uz * vy;
  const ny: number = uz * vx - ux * vz;
  const nz: number = ux * vy - uy * vx;
  const sine: number = nx * nx + ny * ny + nz * nz;
  // Endpoints at offsets 0 and 3 on the first segment, 6 and 9 on the second;
  // -1 stands for the whole segment.
  let first: number;
  let second: number;
  if (sine < 2.5e-16 * a * c) {
    const alpha: number = -d / a;
    const beta: number = (b - d) / a;
    const inside: boolean = 0 <= beta && beta <= 1;
    if (alpha < 0) {
      first = inside ? -1 : 0;
      second = beta <= alpha ? 6 : beta <= 1 ? 9 : -1;
    } else if (alpha > 1) {
      first = inside ? -1 : 3;
      second = beta >= alpha ? 6 : 0 <= beta ? 9 : -1;
    } else {
      first = -1;
      second = 6;
    }
  } else {
    const determinant: number = a * c - b * b;
    const sN: number = b * e - c * d;
    let tN: number;
    let tD: number;
    if (sN <= 0) {
      tN = e;
      tD = c;
      first = 0;
    } else if (sN >= determinant) {
      tN = e + b;
      tD = c;
      first = 3;
    } else {
      tN = a * e - b * d;
      tD = determinant;
      first = -1;
    }
    second = -1;
    if (tN <= 0) {
      second = 6;
      first = -d <= 0 ? 0 : -d >= a ? 3 : -1;
    } else if (tN >= tD) {
      second = 9;
      first = b - d <= 0 ? 0 : b - d >= a ? 3 : -1;
    }
  }
  if (first >= 0 && second >= 0) {
    const dx: number = x[first]! - x[second]!;
    const dy: number = x[first + 1]! - x[second + 1]!;
    const dz: number = x[first + 2]! - x[second + 2]!;
    return dx * dx + dy * dy + dz * dz;
  }
  if (first >= 0) return pointLineSquaredDistance(x, first, 6, 9);
  if (second >= 0) return pointLineSquaredDistance(x, second, 0, 3);
  const height: number = (x[6]! -
    x[0]!) * nx +
    (x[7]! -
    x[1]!) * ny +
    (x[8]! -
    x[2]!) * nz;
  return height * height / sine;
}
