import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHullSegmentSimplex } from "../convex-hull/physical-hull/hullSegment/IHullSegmentSimplex";
import type { IHullSegmentVertex } from "../convex-hull/physical-hull/hullSegment/IHullSegmentVertex";
import { combineHullSegmentSimplex } from "../convex-hull/physical-hull/hullSegment/combineHullSegmentSimplex";
import { isolateHullSegmentVertex } from "../convex-hull/physical-hull/hullSegment/isolateHullSegmentVertex";
import { reduceHullSegmentSimplex } from "../convex-hull/physical-hull/hullSegment/reduceHullSegmentSimplex";
import { closestPackedSegments } from "../segment-geometry/closestPackedSegments";
import type { ISeparation } from "./ISeparation";
import type { ISeparationCore } from "./ISeparationCore";
import type { ISeparationWorkspace } from "./ISeparationWorkspace";
import { centreSharedFeature } from "./centreSharedFeature";
import { separateByFacets } from "./separateByFacets";

/** Supports read before the present simplex is taken as the answer. */
const STEPS: number = 64;

/**
 * How far rounding can move the closest points of two nearly parallel axes
 * from the least distance, for each metre of their length: the angle whose
 * square is lost beside one.
 */
const PARALLEL_SLIP: number = 2 * Math.sqrt(Number.EPSILON);

/**
 * Read the signed separation of two placed cores.
 *
 * Apart, the point of the Minkowski difference nearest the origin is found by
 * GJK (`jrouwe/JoltPhysics@7f019b736a`, MIT, `GJKClosestPoint.h`). A simplex
 * of a polytope repeats a support at the end, so the search ends by itself.
 * Touching or inside, {@link separateByFacets} answers. The radii apply after,
 * as in Coal (`coal-library/coal@dfe836c3e2`, BSD-3-Clause,
 * `include/coal/narrowphase/narrowphase.h:440-834`).
 *
 * @param placedA Seven numbers a bone: the world place, then the quaternion.
 * @param atA First number of A's bone.
 * @param within Give up once the pair is proven at least this far apart.
 * @param out Receives the separation. Null only asks whether the pair is closer
 *   than `within`, which the first proof answers.
 * @returns Whether the pair is closer than `within`.
 */
export function separateCores(
  a: ISeparationCore,
  placedA: Float64Array,
  atA: number,
  b: ISeparationCore,
  placedB: Float64Array,
  atB: number,
  within: number,
  work: ISeparationWorkspace,
  out: ISeparation | null,
): boolean {
  // B's placement in A's frame.
  const ax: number = -placedA[atA + 3]!, ay: number = -placedA[atA + 4]!, az: number = -placedA[atA + 5]!, aw: number = placedA[atA + 6]!;
  const bx: number = placedB[atB + 3]!, by: number = placedB[atB + 4]!, bz: number = placedB[atB + 5]!, bw: number = placedB[atB + 6]!;
  const qx: number = aw * bx + ax * bw + ay * bz - az * by;
  const qy: number = aw * by - ax * bz + ay * bw + az * bx;
  const qz: number = aw * bz + ax * by - ay * bx + az * bw;
  const qw: number = aw * bw - ax * bx - ay * by - az * bz;
  const r00: number = 1 - 2 * (qy * qy + qz * qz), r01: number = 2 * (qx * qy - qw * qz), r02: number = 2 * (qx * qz + qw * qy);
  const r10: number = 2 * (qx * qy + qw * qz), r11: number = 1 - 2 * (qx * qx + qz * qz), r12: number = 2 * (qy * qz - qw * qx);
  const r20: number = 2 * (qx * qz - qw * qy), r21: number = 2 * (qy * qz + qw * qx), r22: number = 1 - 2 * (qx * qx + qy * qy);
  const px: number = placedB[atB]! - placedA[atA]!, py: number = placedB[atB + 1]! - placedA[atA + 1]!, pz: number = placedB[atB + 2]! - placedA[atA + 2]!;
  const hx: number = 2 * (ay * pz - az * py), hy: number = 2 * (az * px - ax * pz), hz: number = 2 * (ax * py - ay * px);
  const tx: number = px + aw * hx + ay * hz - az * hy;
  const ty: number = py + aw * hy + az * hx - ax * hz;
  const tz: number = pz + aw * hz + ax * hy - ay * hx;
  const m: Float64Array = work.relative;
  m[0] = r00;
  m[1] = r01;
  m[2] = r02;
  m[3] = r10;
  m[4] = r11;
  m[5] = r12;
  m[6] = r20;
  m[7] = r21;
  m[8] = r22;
  m[9] = tx;
  m[10] = ty;
  m[11] = tz;

  // The capsules around both cores bound the distance and start the search.
  const { axis, shares } = work;
  for (let k: number = 0; k < 6; k += 3) {
    const x: number = b.axis[k]!, y: number = b.axis[k + 1]!, z: number = b.axis[k + 2]!;
    axis[k] = r00 * x + r01 * y + r02 * z + tx;
    axis[k + 1] = r10 * x + r11 * y + r12 * z + ty;
    axis[k + 2] = r20 * x + r21 * y + r22 * z + tz;
  }
  const between: number = Math.sqrt(closestPackedSegments(a.axis, 0, 3, axis, 0, 3, shares));
  const span: number = between + 2 * (a.reach + b.reach);
  if (between - a.girth - b.girth - PARALLEL_SLIP * span >= within) return false;
  const s: number = shares[0]!, t: number = shares[1]!;
  let vx: number = a.axis[0]! + s * (a.axis[3]! - a.axis[0]!) - axis[0]! - t * (axis[3]! - axis[0]!);
  let vy: number = a.axis[1]! + s * (a.axis[4]! - a.axis[1]!) - axis[1]! - t * (axis[4]! - axis[1]!);
  let vz: number = a.axis[2]! + s * (a.axis[5]! - a.axis[2]!) - axis[2]! - t * (axis[5]! - axis[2]!);
  const radii: number = a.radius + b.radius;
  const touching: number = Math.max(a.tolerance, b.tolerance);

  const { supports } = work.simplex;
  let simplex: IHullSegmentSimplex = work.simplex.first;
  let reduced: IHullSegmentSimplex = work.simplex.second;
  support(vx, vy, vz, supports[0]!);
  isolateHullSegmentVertex(simplex, supports[0]!);
  let used: number = 1;
  let length: number = 0;
  ({ x: vx, y: vy, z: vz } = supports[0]!.w);
  for (let step: number = 0; ; ++step) {
    const square: number = vx * vx + vy * vy + vz * vz;
    length = Math.sqrt(square);
    if (out === null && length - radii < within) return true;
    if (length <= touching || step === STEPS) break;
    let free: number = 0;
    while (used & (1 << free)) ++free;
    const next: IHullSegmentVertex = supports[free]!;
    support(vx, vy, vz, next);
    const least: number = (vx * next.w.x + vy * next.w.y + vz * next.w.z) / length;
    if (least - radii >= within) return false;
    let repeated: boolean = length - least <= 4 * Number.EPSILON * span;
    for (let i: number = 0; i < simplex.size; ++i)
      if (simplex.vertices[i]!.vertex === next.vertex && simplex.vertices[i]!.end === next.end) repeated = true;
    if (repeated) {
      // No plane parts the cores, so rounding hides that they overlap.
      if (least <= 0) length = 0;
      break;
    }
    simplex.vertices[simplex.size++] = next;
    if (!reduceHullSegmentSimplex(simplex, reduced, work.simplex)) {
      length = 0;
      break;
    }
    const nearer: IAutoMovieVector3 = combineHullSegmentSimplex(reduced, work.simplex.ray);
    // Rounding ends the descent of the distance.
    if (nearer.x * nearer.x + nearer.y * nearer.y + nearer.z * nearer.z >= square) {
      --simplex.size;
      if (least <= 0) length = 0;
      break;
    }
    const previous: IHullSegmentSimplex = simplex;
    simplex = reduced;
    reduced = previous;
    ({ x: vx, y: vy, z: vz } = nearer);
    used = 0;
    for (let i: number = 0; i < simplex.size; ++i) used |= 1 << simplex.vertices[i]!.slot;
  }

  if (out === null && length - radii < within) return true;
  const { found } = work;
  let slack: number = touching;
  if (length <= touching) separateByFacets(a, b, work);
  else {
    found[0] = -vx / length; found[1] = -vy / length; found[2] = -vz / length; found[3] = length;
    found[4] = 0; found[5] = 0; found[6] = 0;
    for (let i: number = 0; i < simplex.size; ++i) {
      const from: number = 3 * simplex.vertices[i]!.vertex;
      const weight: number = simplex.weights[i]!;
      for (let k: number = 0; k < 3; ++k) found[4 + k]! += weight * a.vertices[from + k]!;
    }
    // A short gap leaves its direction to rounding.
    slack += 8 * Number.EPSILON * span * span / length;
  }
  const distance: number = found[3]! - radii;
  if (distance >= within) return false;
  if (out === null) return true;
  if (a.count > 1 && b.count > 1) centreSharedFeature(a, b, work, slack);

  // Back to the world, on the surfaces.
  const nx: number = found[0]!, ny: number = found[1]!, nz: number = found[2]!;
  const ix: number = found[4]! + a.radius * nx, iy: number = found[5]! + a.radius * ny, iz: number = found[6]! + a.radius * nz;
  // The quaternion above is A's conjugate.
  const jx: number = -2 * (ay * iz - az * iy), jy: number = -2 * (az * ix - ax * iz), jz: number = -2 * (ax * iy - ay * ix);
  const kx: number = -2 * (ay * nz - az * ny), ky: number = -2 * (az * nx - ax * nz), kz: number = -2 * (ax * ny - ay * nx);
  const { normal, pointA, pointB } = out;
  out.distance = distance;
  normal.x = nx + aw * kx - (ay * kz - az * ky);
  normal.y = ny + aw * ky - (az * kx - ax * kz);
  normal.z = nz + aw * kz - (ax * ky - ay * kx);
  pointA.x = placedA[atA]! + ix + aw * jx - (ay * jz - az * jy);
  pointA.y = placedA[atA + 1]! + iy + aw * jy - (az * jx - ax * jz);
  pointA.z = placedA[atA + 2]! + iz + aw * jz - (ax * jy - ay * jx);
  pointB.x = pointA.x + distance * normal.x;
  pointB.y = pointA.y + distance * normal.y;
  pointB.z = pointA.z + distance * normal.z;
  return true;

  /** The point of the difference A - B furthest against a direction. */
  function support(x: number, y: number, z: number, out: IHullSegmentVertex): void {
    const va: Float64Array = a.vertices, vb: Float64Array = b.vertices;
    let i: number = 0, j: number = 0;
    let least: number = Infinity;
    for (let k: number = 0, o: number = 0; k < a.count; ++k, o += 3) {
      const along: number = va[o]! * x + va[o + 1]! * y + va[o + 2]! * z;
      if (along < least) {
        least = along;
        i = k;
      }
    }
    const lx: number = r00 * x + r10 * y + r20 * z, ly: number = r01 * x + r11 * y + r21 * z, lz: number = r02 * x + r12 * y + r22 * z;
    let most: number = -Infinity;
    for (let k: number = 0, o: number = 0; k < b.count; ++k, o += 3) {
      const along: number = vb[o]! * lx + vb[o + 1]! * ly + vb[o + 2]! * lz;
      if (along > most) {
        most = along;
        j = k;
      }
    }
    const x2: number = vb[3 * j]!, y2: number = vb[3 * j + 1]!, z2: number = vb[3 * j + 2]!;
    out.vertex = i;
    out.end = j;
    out.w.x = va[3 * i]! - (r00 * x2 + r01 * y2 + r02 * z2 + tx);
    out.w.y = va[3 * i + 1]! - (r10 * x2 + r11 * y2 + r12 * z2 + ty);
    out.w.z = va[3 * i + 2]! - (r20 * x2 + r21 * y2 + r22 * z2 + tz);
  }
}
