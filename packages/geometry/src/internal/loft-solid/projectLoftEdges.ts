import { ceilLog2Binary64 } from "../binary64/binary64Operations/ceilLog2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { loftProjectionError } from "./loftProjectionError";

// At these exponents a fourth power stays within the normal range.
const LOW: number = powerOfTwo(-250);
const HIGH: number = powerOfTwo(250);

/**
 * Project in scaled coordinates and measure the residual in the caller's units.
 *
 * The face coordinates divide products of two dot products. A common
 * power of two cancels in the ratios and preserves the edge ordering.
 * An unresolved projection needs the original points on their exact grid.
 */
export function projectLoftEdges(
  px: number, py: number, pz: number,
  ux: number, uy: number, uz: number,
  vx: number, vy: number, vz: number,
  shared: Float64Array,
  limit: number,
  byLength: boolean = false,
): number | undefined {
  const u: number = Math.max(Math.abs(ux), Math.abs(uy), Math.abs(uz));
  const v: number = Math.max(Math.abs(vx), Math.abs(vy), Math.abs(vz));
  const largest: number = Math.max(u, v);
  // Detect overflow in a difference of input coordinates.
  if (largest === Infinity) return undefined;
  // Normalize by the edges. A distant point can still project inside
  // a tiny face, so its offset cannot determine the scale of the face.
  const factor: number = largest > 0 && (
    u < LOW || v < LOW || largest > HIGH ||
    Math.abs(px) > HIGH || Math.abs(py) > HIGH || Math.abs(pz) > HIGH
  ) ? powerOfTwo(Math.max(-1022, Math.min(1023, -ceilLog2Binary64(largest)))) : 1;
  const uxn: number = ux *
    factor, uyn: number = uy *
    factor, uzn: number = uz *
    factor;
  const vxn: number = vx *
    factor, vyn: number = vy *
    factor, vzn: number = vz *
    factor;
  const uu: number = uxn * uxn + uyn * uyn + uzn * uzn;
  const uv: number = uxn * vxn + uyn * vyn + uzn * vzn;
  const vv: number = vxn * vxn + vyn * vyn + vzn * vzn;
  const pu: number = (px * uxn + py * uyn + pz * uzn) * factor;
  const pv: number = (px * vxn + py * vyn + pz * vzn) * factor;
  const area: number = uu * vv - uv * uv;
  // Apply the same Gram and radius tests as the prepared projection.
  // The radius is in original units even when the edges are scaled.
  const scale: number = px * px + py * py + pz * pz +
    (factor === 1 ? uu : ux * ux + uy * uy + uz * uz) +
    (factor === 1 ? vv : vx * vx + vy * vy + vz * vz);
  const radius: number = byLength
    ? 16 * Number.EPSILON * Math.sqrt(scale)
    : 256 * Number.EPSILON * Number.EPSILON * scale;
  // A zero edge already reduces the problem to a segment. No Gram
  // determinant decides its projection.
  if (
    (u > 0 && v > 0 && area <= 32 * Number.EPSILON * uu * vv) ||
    (limit > 0 && limit < Infinity && limit <= radius)
  ) return undefined;
  let s: number = area > 0 ? (vv * pu - uv * pv) / area : -1;
  let t: number = area > 0 ? (uu * pv - uv * pu) / area : -1;
  if (s < 0 || t < 0 || s + t > 1) {
    // The closest place lies on one of the three edges.
    const e1: number = uu > 0 ? Math.min(1, Math.max(0, pu / uu)) : 0;
    const e2: number = vv > 0 ? Math.min(1, Math.max(0, pv / vv)) : 0;
    const ww: number = uu - 2 * uv + vv;
    const e3: number = ww > 0
      ? Math.min(1, Math.max(0, (uu - uv + pv - pu) / ww))
      : 0;
    const d1: number = e1 * e1 * uu - 2 * e1 * pu;
    const d2: number = e2 * e2 * vv - 2 * e2 * pv;
    const f3: number = 1 - e3;
    const d3: number = f3 * f3 * uu + 2 * f3 * e3 * uv + e3 * e3 * vv -
      2 * f3 * pu -
      2 * e3 * pv;
    if (d1 <= d2 && d1 <= d3) {
      s = e1;
      t = 0;
    } else if (d2 <= d3) {
      s = 0;
      t = e2;
    } else {
      s = f3;
      t = e3;
    }
  }
  const qx: number = px - s * ux - t * vx;
  const qy: number = py - s * uy - t * vy;
  const qz: number = pz - s * uz - t * vz;
  const d: number = byLength
    ? hypotBinary64(qx, qy, qz)
    : qx * qx + qy * qy + qz * qz;
  if (d < Infinity) {
    // A scaled dot and a length do not share the squared-distance units.
    // Leave comparisons on those exceptional paths to the original grid.
    shared[0] = factor === 1 && !byLength
      ? loftProjectionError(scale, uu, uv, vv, pu, pv, s, t)
      : Infinity;
    shared[1] = s;
    shared[2] = t;
  }
  return d;
}
