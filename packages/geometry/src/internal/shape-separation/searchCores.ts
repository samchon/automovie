import type { IAutoMovieVector3 } from "@automovie/interface";

import { lowerSum } from "../binary64/directedOperations/lowerSum";
import { upperSum } from "../binary64/directedOperations/upperSum";
import type { IHullSegmentSimplex } from "../convex-hull/physical-hull/hullSegment/IHullSegmentSimplex";
import type { IHullSegmentVertex } from "../convex-hull/physical-hull/hullSegment/IHullSegmentVertex";
import { combineHullSegmentSimplex } from "../convex-hull/physical-hull/hullSegment/combineHullSegmentSimplex";
import { isolateHullSegmentVertex } from "../convex-hull/physical-hull/hullSegment/isolateHullSegmentVertex";
import { reduceHullSegmentSimplex } from "../convex-hull/physical-hull/hullSegment/reduceHullSegmentSimplex";
import { closestPackedSegments } from "../segment-geometry/closestPackedSegments";
import type { ISeparationCore } from "./ISeparationCore";
import type { ISeparationWorkspace } from "./ISeparationWorkspace";
import { separateByFacets } from "./separateByFacets";
import { separationScale } from "./separationScale";

/**
 * How far rounding can move the closest points of two nearly parallel axes
 * from the least distance, for each metre of their length: the angle whose
 * square is lost beside one.
 */
const PARALLEL_SLIP: number = 2 * Math.sqrt(Number.EPSILON);

/**
 * Search the signed separation of the hulls of two placed cores. Discs are not
 * read here.
 *
 * Apart, the point of the Minkowski difference nearest the origin is found by
 * GJK (`jrouwe/JoltPhysics@7f019b736a`, MIT, `GJKClosestPoint.h`). A simplex
 * of a polytope repeats a support at the end, so the search ends by itself:
 * every round lowers the distance, and a polytope has a finite number of
 * simplices. No count of rounds ends it before the answer.
 * Touching or inside, {@link separateByFacets} answers. Two segments, or a point and a
 * segment, need no search, because the nearest points of their axes are the answer.
 *
 * Writes `work.relative`, the normal, the distance without the radii and A's point
 * to `work.found`, and the ways out to `work.ways`, all in A's frame. `work.under` and
 * `work.over` receive how far the search itself leaves the distance open. Apart, it may lie as
 * low as the last supporting plane between the cores. Every facet bounds the distance from
 * below, but an edge pair that gains no more than the touch band is passed over, and the cores
 * may lie that band apart.
 *
 * @reference [Jolt Physics](https://github.com/jrouwe/JoltPhysics): the search of the
 * nearest point by GJK
 * @reference [Coal](https://github.com/coal-library/coal): two capsules answered by the
 * nearest points of their segments
 * @param within Give up once the pair is proven at least this far apart.
 * @param quick Only prove whether the pair is closer than that, and write no answer.
 * @param margin Metres by which a listed way out may be longer than the shortest.
 * @param met Whether the pair is expected to overlap. Then the facets are asked first.
 * @returns Height below which vertices belong to one supporting feature, or -1 where
 *   the pair is not closer than `within`.
 */
export function searchCores(
  a: ISeparationCore,
  placedA: Float64Array,
  atA: number,
  b: ISeparationCore,
  placedB: Float64Array,
  atB: number,
  within: number,
  work: ISeparationWorkspace,
  quick: boolean,
  margin: number,
  met: boolean,
  error: number = 0,
): number {
  // B's placement in A's frame.
  const ax: number = -placedA[atA +
    3]!, ay: number = -placedA[atA +
    4]!, az: number = -placedA[atA +
    5]!, aw: number = placedA[atA +
    6]!;
  const bx: number = placedB[atB +
    3]!, by: number = placedB[atB +
    4]!, bz: number = placedB[atB +
    5]!, bw: number = placedB[atB +
    6]!;
  const sameTurn = a.extrusion !== undefined && a.extrusion === b.extrusion &&
    ((ax === -bx && ay === -by && az === -bz && aw === bw) ||
     (ax === bx && ay === by && az === bz && aw === -bw));
  const qx: number = aw * bx + ax * bw + ay * bz - az * by;
  const qy: number = aw * by - ax * bz + ay * bw + az * bx;
  const qz: number = aw * bz + ax * by - ay * bx + az * bw;
  const qw: number = aw * bw - ax * bx - ay * by - az * bz;
  const r00: number = 1 -
    2 * (qy * qy +
    qz * qz), r01: number = 2 *
    (qx * qy -
    qw * qz), r02: number = 2 *
    (qx * qz +
    qw * qy);
  const r10: number = 2 *
    (qx * qy +
    qw * qz), r11: number = 1 -
    2 * (qx * qx +
    qz * qz), r12: number = 2 *
    (qy * qz -
    qw * qx);
  const r20: number = 2 *
    (qx * qz -
    qw * qy), r21: number = 2 *
    (qy * qz +
    qw * qx), r22: number = 1 -
    2 * (qx * qx +
    qy * qy);
  const px: number = placedB[atB]! -
    placedA[atA]!, py: number = placedB[atB +
    1]! -
    placedA[atA +
    1]!, pz: number = placedB[atB +
    2]! -
    placedA[atA +
    2]!;
  const hx: number = 2 *
    (ay * pz -
    az * py), hy: number = 2 *
    (az * px -
    ax * pz), hz: number = 2 *
    (ax * py -
    ay * px);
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

  const { found, ways } = work;
  // Certified triangle lower bound on the distance between the two centres.
  // `error` is the caller's outward bound for the frame transform and
  // translation rounding, including gradual underflow. For a rounded rotation
  // R and translation t: |A - (R B + t)| >= max(|A| - |B| - |t|,
  // |t| - |A| - |B|, |B| - |A| - |t|) - error, using a component maximum as a
  // lower bound on a norm and a directed L1 sum as an upper bound.
  if (within < Infinity && error >= 0 && error < Infinity) {
    const acx: number = Math.abs(a.centre[0]!);
    const acy: number = Math.abs(a.centre[1]!);
    const acz: number = Math.abs(a.centre[2]!);
    const bcx: number = Math.abs(b.centre[0]!);
    const bcy: number = Math.abs(b.centre[1]!);
    const bcz: number = Math.abs(b.centre[2]!);
    const tcx: number = Math.abs(tx);
    const tcy: number = Math.abs(ty);
    const tcz: number = Math.abs(tz);
    const l1A: number = upperSum(upperSum(acx, acy), acz);
    const l1B: number = upperSum(upperSum(bcx, bcy), bcz);
    const l1T: number = upperSum(upperSum(tcx, tcy), tcz);
    const centreLower: number = Math.max(
      lowerSum(lowerSum(Math.max(acx, acy, acz), -l1B), -upperSum(l1T, error)),
      lowerSum(lowerSum(Math.max(tcx, tcy, tcz), -l1A), -upperSum(l1B, error)),
      lowerSum(lowerSum(Math.max(bcx, bcy, bcz), -l1A), -upperSum(l1T, error)),
    );
    const gapLower: number = lowerSum(centreLower, -upperSum(a.reach, b.reach));
    if (gapLower >= within) return -1;
  }
  // The capsules around both cores bound the distance and start the search.
  const girthA: number = a.girth;
  const girthB: number = b.girth;
  const { axis, shares } = work;
  const scale: number = separationScale(
    Math.max(a.reach, b.reach, Math.abs(tx), Math.abs(ty), Math.abs(tz)),
  );
  // Centre both axes at the same endpoint before scaling. The temporary
  // polygon is free until the shared feature is constructed.
  const first: Float64Array = work.polygons[0];
  for (let k: number = 0; k < 6; k += 3) {
    const x: number = b.axis[k]!, y: number = b.axis[k +
      1]!, z: number = b.axis[k +
      2]!;
    first[k] = (a.axis[k]! - a.axis[0]!) * scale;
    first[k + 1] = (a.axis[k + 1]! - a.axis[1]!) * scale;
    first[k + 2] = (a.axis[k + 2]! - a.axis[2]!) * scale;
    axis[k] = -difference(a.axis[0]!, r00 * x + r01 * y + r02 * z, tx) * scale;
    axis[k +
      1] =
      -difference(a.axis[1]!, r10 * x + r11 * y + r12 * z, ty) * scale;
    axis[k +
      2] =
      -difference(a.axis[2]!, r20 * x + r21 * y + r22 * z, tz) * scale;
  }
  const between: number = Math.sqrt(
    closestPackedSegments(first, 0, 3, axis, 0, 3, shares),
  ) / scale;
  const span: number = between + 2 * (a.reach + b.reach);
  if (between - girthA - girthB - PARALLEL_SLIP * span >= within) return -1;
  const s: number = shares[0]!, t: number = shares[1]!;
  let vx: number = s * first[3]! - axis[0]! - t * (axis[3]! - axis[0]!);
  let vy: number = s * first[4]! - axis[1]! - t * (axis[4]! - axis[1]!);
  let vz: number = s * first[5]! - axis[2]! - t * (axis[5]! - axis[2]!);
  const radii: number = a.radius + b.radius;
  const touching: number = Math.max(a.tolerance, b.tolerance);

  const { supports } = work.simplex;
  let simplex: IHullSegmentSimplex = work.simplex.first;
  let reduced: IHullSegmentSimplex = work.simplex.second;
  let used: number = 1;
  // Two points or segments are their own axes, so their nearest points are found already.
  const known: boolean = a.count <= 2 &&
    b.count <= 2 &&
    (a.count === 1 ||
    b.count === 1 ||
    crossing());
  const searchedFacets = met && !quick && !known;
  if (searchedFacets) {
    // Beyond what counts as a touch the search below would only find that the facets have to answer.
    separateByFacets(a, b, work, margin + touching, sameTurn);
    work.under = 0;
    work.over = 2 * touching;
    if (found[3]! <= -touching)
      return found[3]! - radii >= within ? -1 : touching;
  }
  let length: number = known ? Math.sqrt(vx * vx + vy * vy + vz * vz) : 0;
  /** Height of the last supporting plane across the ray, in the scaled frame. */
  let least: number = 0;
  if (!known) {
    support(vx, vy, vz, supports[0]!);
    isolateHullSegmentVertex(simplex, supports[0]!);
    ({ x: vx, y: vy, z: vz } = supports[0]!.w);
  }
  while (!known) {
    const square: number = vx * vx + vy * vy + vz * vz;
    length = Math.sqrt(square);
    if (quick && length / scale - radii < within) return 0;
    if (length / scale <= touching) break;
    let free: number = 0;
    while (used & (1 << free)) ++free;
    const next: IHullSegmentVertex = supports[free]!;
    support(vx, vy, vz, next);
    least = (vx * next.w.x + vy * next.w.y + vz * next.w.z) / length;
    if (least / scale - radii >= within) return -1;
    let repeated: boolean = length - least <=
      4 * Number.EPSILON * (span *
      scale);
    for (let i: number = 0; i < simplex.size; ++i)
      if (
        simplex.vertices[i]!.vertex === next.vertex &&
        simplex.vertices[i]!.end === next.end
      )
        repeated = true;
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
    const nearer: IAutoMovieVector3 = combineHullSegmentSimplex(
      reduced,
      work.simplex.ray,
    );
    // Rounding ends the descent of the distance.
    if (
      nearer.x * nearer.x + nearer.y * nearer.y + nearer.z * nearer.z >=
      square
    ) {
      --simplex.size;
      if (least <= 0) length = 0;
      break;
    }
    const previous: IHullSegmentSimplex = simplex;
    simplex = reduced;
    reduced = previous;
    ({ x: vx, y: vy, z: vz } = nearer);
    used = 0;
    for (let i: number = 0; i < simplex.size; ++i)
      used |= 1 << simplex.vertices[i]!.slot;
  }

  const metres: number = length / scale;
  if (quick && metres - radii < within) return 0;
  let slack: number = touching;
  if (metres <= touching) {
    // The simplex uses its own buffers. A prior facet answer is still intact.
    if (!searchedFacets) separateByFacets(a, b, work, margin + touching, sameTurn);
    work.under = 0;
    work.over = 2 * touching;
  } else {
    if (known) {
      // Rounding can leave the points of both axes beside the nearest ones.
      const along = (ends: Float64Array, at: number): number =>
        vx * ends[at]! + vy * ends[at + 1]! + vz * ends[at + 2]!;
      least = (Math.min(along(first, 0), along(first, 3)) - Math.max(along(axis, 0), along(axis, 3))) / length;
    }
    work.under = Math.max(0, metres - least / scale);
    work.over = 0;
    found[0] =
      -vx / length;
    found[1] =
      -vy / length;
    found[2] =
      -vz / length;
    found[3] =
      metres;
    found[4] = 0;
    found[5] = 0;
    found[6] = 0;
    const mixed: boolean = a.count === 1 || b.count === 1;
    if (mixed) found.fill(0, 7, 10);
    if (known)
      for (let k: number = 0; k < 3; ++k) {
        found[4 + k] = a.axis[k]! + s * (a.axis[3 + k]! - a.axis[k]!);
        if (mixed) found[7 + k] = b.axis[k]! + t * (b.axis[3 + k]! - b.axis[k]!);
      }
    else for (let i: number = 0; i < simplex.size; ++i) {
      const from: number = 3 * simplex.vertices[i]!.vertex;
      const weight: number = simplex.weights[i]!;
      const other: number = 3 * simplex.vertices[i]!.end;
      for (let k: number = 0; k < 3; ++k) {
        found[4 + k]! += weight * a.vertices[from + k]!;
        if (mixed) found[7 + k]! += weight * b.vertices[other + k]!;
      }
    }
    ways.length = 0;
    ways.push(metres, found[0], found[1], found[2]);
    // A short gap leaves its direction to rounding.
    slack += 8 * Number.EPSILON * span * (span * scale) / length;
  }
  return found[3]! - radii - work.under >= within ? -1 : slack;

  /** Whether both axes stand far enough from parallel for rounding to leave their nearest points. */
  function crossing(): boolean {
    const [ux, uy, uz]: readonly [number, number, number] = [
      first[3]!,
      first[4]!,
      first[5]!,
    ];
    const vx: number = axis[3]! -
      axis[0]!, vy: number = axis[4]! -
      axis[1]!, vz: number = axis[5]! -
      axis[2]!;
    const x: number = uy * vz -
      uz * vy, y: number = uz * vx -
      ux * vz, z: number = ux * vy -
      uy * vx;
    return x * x + y * y + z * z >=
      CROSSING * (ux * ux + uy * uy + uz * uz) * (vx * vx + vy * vy + vz * vz);
  }

  /** The point of the difference A - B furthest against a direction. */
  function support(
    x: number,
    y: number,
    z: number,
    out: IHullSegmentVertex,
  ): void {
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
    const lx: number = r00 * x +
      r10 * y +
      r20 * z, ly: number = r01 * x +
      r11 * y +
      r21 * z, lz: number = r02 * x +
      r12 * y +
      r22 * z;
    let most: number = -Infinity;
    for (let k: number = 0, o: number = 0; k < b.count; ++k, o += 3) {
      const along: number = vb[o]! * lx + vb[o + 1]! * ly + vb[o + 2]! * lz;
      if (along > most) {
        most = along;
        j = k;
      }
    }
    const x2: number = vb[3 *
      j]!, y2: number = vb[3 * j +
      1]!, z2: number = vb[3 * j +
      2]!;
    out.vertex = i;
    out.end = j;
    out.w.x =
      difference(va[3 * i]!, r00 * x2 + r01 * y2 + r02 * z2, tx) * scale;
    out.w.y =
      difference(va[3 * i + 1]!, r10 * x2 + r11 * y2 + r12 * z2, ty) * scale;
    out.w.z =
      difference(va[3 * i + 2]!, r20 * x2 + r21 * y2 + r22 * z2, tz) * scale;
  }
}

/**
 * Least square of the sine between two axes whose nearest points answer directly. Rounding
 * moves these points by its share of the length over the sine twice, and the gap between
 * them by that over the sine once, so at this angle it stays below a hundred roundings.
 */
const CROSSING: number = 1e-4;

/** Subtract the translated coordinate with the low part of its FastTwoSum. */
function difference(a: number, b: number, shift: number): number {
  const sum: number = b + shift;
  if (a === 0 || b === 0 || shift === 0) return a - sum;
  const low: number = Math.abs(b) >= Math.abs(shift)
    ? (b - sum) + shift
    : (shift - sum) + b;
  return (a - sum) - low;
}
