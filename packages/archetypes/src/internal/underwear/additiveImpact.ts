import { edgeEdgeSquaredDistance } from "./edgeEdgeSquaredDistance";
import { pointTriangleSquaredDistance } from "./pointTriangleSquaredDistance";

/**
 * Conservative time in [0, 1] at which a point and triangle, or two edges,
 * moving linearly from `x` by `dx` come into contact, or Infinity when they
 * stay apart.
 *
 * Additive CCD (Li, Kaufman and Jiang 2021, "Codimensional Incremental
 * Potential Contact", ACM TOG 40(4):170), ported from IPC Toolkit
 * `AdditiveCCD::point_triangle_ccd`, `edge_edge_ccd` and `additive_ccd` (MIT,
 * commit 3a040dd2062cdbf06ca916b76843f6bc2ccd7c22,
 * `src/ipc/ccd/additive_ccd.cpp`) with no minimum separation, maximum time 1,
 * unlimited iterations and the default rescaling 0.9. Without their mean, the
 * displacements bound how fast the distance d can close, so a step of 0.9 d
 * over that bound cannot reach contact. Steps advance until d falls below a
 * tenth of its initial value, returning the time before that step, or until
 * time 1. Upstream lets the last step pass time 1 and can report a contact
 * that only comes after it; here the last step ends at time 1. Points already
 * in contact return 0. `x` holds a point and triangle corners, or two edges'
 * endpoints, in XYZ order. Overwrites both arrays.
 */
export function additiveImpact(
  x: Float64Array,
  dx: Float64Array,
  edges: boolean,
): number {
  let squared: number = edges
    ? edgeEdgeSquaredDistance(x)
    : pointTriangleSquaredDistance(x);
  if (!(squared > 0)) return 0;
  for (let k: number = 0; k < 3; ++k) {
    const mean: number = (dx[k]! + dx[k + 3]! + dx[k + 6]! + dx[k + 9]!) / 4;
    for (let i: number = k; i < 12; i += 3) dx[i]! -= mean;
  }
  const first: number = dx[0]! * dx[0]! + dx[1]! * dx[1]! + dx[2]! * dx[2]!;
  const second: number = dx[3]! * dx[3]! + dx[4]! * dx[4]! + dx[5]! * dx[5]!;
  const third: number = dx[6]! * dx[6]! + dx[7]! * dx[7]! + dx[8]! * dx[8]!;
  const fourth: number = dx[9]! * dx[9]! +
    dx[10]! * dx[10]! +
    dx[11]! * dx[11]!;
  const length: number = edges
    ? Math.sqrt(Math.max(first, second)) + Math.sqrt(Math.max(third, fourth))
    : Math.sqrt(first) + Math.sqrt(Math.max(second, third, fourth));
  let distance: number = Math.sqrt(squared);
  // The first step already passes time 1.
  if (!(length > 0) || 0.9 * distance > length) return Infinity;
  const gap: number = 0.1 * distance;
  if (separated(x, dx, edges, gap)) return Infinity;
  let time: number = 0;
  for (;;) {
    const rest: number = 1 - time;
    const step: number = Math.min(0.9 * distance / length, rest);
    for (let i: number = 0; i < 12; ++i) x[i]! += step * dx[i]!;
    squared =
      edges ? edgeEdgeSquaredDistance(x) : pointTriangleSquaredDistance(x);
    // A zero edge distance can only be a line distance between nearly
    // parallel edges, since steps stop short of contact; measure endpoints.
    if (edges && !(squared > 0))
      squared = Math.min(
        (x[0]! - x[6]!) ** 2 + (x[1]! - x[7]!) ** 2 + (x[2]! - x[8]!) ** 2,
        (x[0]! - x[9]!) ** 2 + (x[1]! - x[10]!) ** 2 + (x[2]! - x[11]!) ** 2,
        (x[3]! - x[6]!) ** 2 + (x[4]! - x[7]!) ** 2 + (x[5]! - x[8]!) ** 2,
        (x[3]! - x[9]!) ** 2 + (x[4]! - x[10]!) ** 2 + (x[5]! - x[11]!) ** 2,
      );
    distance = Math.sqrt(squared);
    if (time > 0 && !(distance >= gap)) return time;
    if (step === rest) return Infinity;
    time += step;
  }
}

/**
 * Try the face normal or the common perpendicular of the edges. Parallel
 * edges use their transverse offset. For coplanar slides also test the
 * in-plane edge normals and the lines between corners. A failed search
 * leaves the original additive steps and contact time unchanged.
 */
function separated(
  x: Float64Array,
  dx: Float64Array,
  edges: boolean,
  gap: number,
): boolean {
  const i: number = edges ? 0 : 6;
  const ux: number = x[3]! - x[i]!;
  const uy: number = x[4]! - x[i + 1]!;
  const uz: number = x[5]! - x[i + 2]!;
  const vx: number = x[9]! - x[6]!;
  const vy: number = x[10]! - x[7]!;
  const vz: number = x[11]! - x[8]!;
  let nx: number = uy * vz - uz * vy;
  let ny: number = uz * vx - ux * vz;
  let nz: number = ux * vy - uy * vx;
  if (edges && nx === 0 && ny === 0 && nz === 0) {
    const ax: number = x[0]! - x[6]!;
    const ay: number = x[1]! - x[7]!;
    const az: number = x[2]! - x[8]!;
    const along: number = (ax * ux +
      ay * uy +
      az * uz) /
      (ux * ux +
      uy * uy +
      uz * uz);
    nx = ax - along * ux;
    ny = ay - along * uy;
    nz = az - along * uz;
  }
  if (clears(x, dx, edges, gap, nx, ny, nz)) return true;
  for (let a: number = edges ? 0 : 3; a < 12; a += edges ? 6 : 3) {
    const b: number = a === 9 ? 3 : a + 3;
    const ex: number = x[b]! - x[a]!;
    const ey: number = x[b + 1]! - x[a + 1]!;
    const ez: number = x[b + 2]! - x[a + 2]!;
    if (
      clears(x, dx, edges, gap, ey * nz - ez * ny, ez * nx - ex * nz, ex * ny - ey * nx)
    )
      return true;
  }
  const split: number = edges ? 6 : 3;
  for (let a: number = 0; a < split; a += 3)
    for (let b: number = split; b < 12; b += 3)
      if (
        clears(x, dx, edges, gap, x[a]! - x[b]!, x[a + 1]! - x[b + 1]!, x[a + 2]! - x[b + 2]!)
      )
        return true;
  return false;
}

/**
 * Every vertex-pair projection on a fixed axis is affine in time. If all
 * pairs clear the gap on the same side at both ends, every convex
 * combination clears it throughout.
 */
function clears(
  x: Float64Array,
  dx: Float64Array,
  edges: boolean,
  gap: number,
  nx: number,
  ny: number,
  nz: number,
): boolean {
  const threshold: number = gap * Math.sqrt(nx * nx + ny * ny + nz * nz);
  if (!(threshold > 0)) return false;
  const split: number = edges ? 6 : 3;
  let sign: number = 0;
  for (let a: number = 0; a < split; a += 3)
    for (let b: number = split; b < 12; b += 3) {
      const px: number = nx * (x[a]! - x[b]!);
      const py: number = ny * (x[a + 1]! - x[b + 1]!);
      const pz: number = nz * (x[a + 2]! - x[b + 2]!);
      const tx: number = nx * (dx[a]! - dx[b]!);
      const ty: number = ny * (dx[a + 1]! - dx[b + 1]!);
      const tz: number = nz * (dx[a + 2]! - dx[b + 2]!);
      const start: number = px + py + pz;
      if (sign === 0) sign = Math.sign(start);
      const error: number = 16 * Number.EPSILON *
        (Math.abs(px) +
          Math.abs(py) +
          Math.abs(pz) +
          Math.abs(tx) +
          Math.abs(ty) +
          Math.abs(tz));
      if (
        !(sign * start + Math.min(0, sign * (tx + ty + tz)) >
        threshold + error)
      )
        return false;
    }
  return true;
}
