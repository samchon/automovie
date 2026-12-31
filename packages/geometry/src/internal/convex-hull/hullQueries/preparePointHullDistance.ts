import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
import {
  type IMotionKeyFraction,
  addMotionKeyFractions,
  compareMotionKeyFractions,
  divideMotionKeyFractions,
  multiplyMotionKeyFractions,
  sqrtMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
} from "../../exact-polynomials/motionKeyFraction";
import { nestedCoordinateRounding } from "../../scalar-arithmetic/nestedCoordinateRounding";
import { ORDINARY_MIN } from "../../segment-geometry/closestSegmentDistanceSquared/ORDINARY_MIN";
import { segmentShare } from "../../segment-geometry/segmentShare";
import { prepareHullSide } from "./prepareHullSide";

/**
 * Prepare a reader of a point's distance to a convex hull on the XZ plane.
 *
 * `0` inside, otherwise the distance to the nearest boundary. A one- or
 * two-vertex hull measures to its vertex or segment; an empty hull gives
 * `Infinity`. For a convex polygon of 3+ vertices, a single pass checks
 * edge orientation and evaluates segment distance only on facing edges
 * (`side < 0`), where the closest boundary point must lie.
 */
export function preparePointHullDistance(
  hull: readonly IAutoMovieVector3[],
): (point: IAutoMovieVector3) => number {
  const count: number = hull.length;
  if (count === 0) return (): number => Infinity;
  if (count === 1) {
    const x: number = hull[0]!.x;
    const z: number = hull[0]!.z;
    return (point: IAutoMovieVector3): number =>
      hypotBinary64(point.x - x, point.z - z);
  }
  if (count === 2) {
    const ox: number = hull[0]!.x;
    const oz: number = hull[0]!.z;
    const bx: number = hull[1]!.x;
    const bz: number = hull[1]!.z;
    // A clamped coordinate is exact even if subtracting the endpoints overflows.
    if (ox === bx || oz === bz) {
      const lowX: number = Math.min(ox, bx);
      const highX: number = Math.max(ox, bx);
      const lowZ: number = Math.min(oz, bz);
      const highZ: number = Math.max(oz, bz);
      return (point: IAutoMovieVector3): number => {
        const px: number = point.x;
        const pz: number = point.z;
        return hypotBinary64(
          px - Math.max(lowX, Math.min(highX, px)),
          pz - Math.max(lowZ, Math.min(highZ, pz)),
        );
      };
    }
    const dx: number = bx - ox;
    const dz: number = bz - oz;
    const size: number = Math.max(Math.abs(dx), Math.abs(dz));
    const lenSq: number =
      size >= 1e-150 && size <= 1e150 ? dx * dx + dz * dz : 0;
    let extreme: ReturnType<typeof prepareExactSegment> | undefined;
    return (point: IAutoMovieVector3): number => {
      const px: number = point.x;
      const pz: number = point.z;
      const rx: number = px - ox;
      const rz: number = pz - oz;
      const reach: number = Math.max(size, Math.abs(rx), Math.abs(rz));
      if (lenSq > 0 && reach <= 1e150) {
        const t: number = segmentShare(rx * dx + rz * dz, lenSq);
        const vx: number = t === 1 ? px - bx : rx - t * dx;
        const vz: number = t === 1 ? pz - bz : rz - t * dz;
        // Near the line, projection rounding can hide a real separation.
        if (Math.max(Math.abs(vx), Math.abs(vz)) > nestedCoordinateRounding(reach))
          return hypotBinary64(vx, vz);
      }
      extreme ??= prepareExactSegment(ox, oz, bx, bz);
      return sqrtMotionKeyFraction(extreme(toMotionKeyFraction(px), toMotionKeyFraction(pz)), 0);
    };
  }
  const { x, z, reach, side } = prepareHullSide(hull);
  // A convex cycle can begin with several coincident or collinear vertices.
  let base: number = 1;
  while (base < count && x[base] === x[0] && z[base] === z[0]) ++base;
  let winding: number = 0;
  for (let i: number = base + 1; i < count && winding === 0; ++i)
    winding = side(0, base, x[i]!, z[i]!);
  if (winding === 0) {
    const axis: Float64Array = base < count && x[base] !== x[0] ? x : z;
    let low: number = 0;
    let high: number = 0;
    for (let i: number = 1; i < count; ++i) {
      if (axis[i]! < axis[low]!) low = i;
      if (axis[i]! > axis[high]!) high = i;
    }
    return preparePointHullDistance([
      { x: x[low]!, y: 0, z: z[low]! },
      { x: x[high]!, y: 0, z: z[high]! },
    ]);
  }
  const clockwise: boolean = winding < 0;
  const dx: Float64Array = new Float64Array(count);
  const dz: Float64Array = new Float64Array(count);
  const lenSq: Float64Array = new Float64Array(count);
  // A span or projection outside the safe square range uses the original
  // coordinates. Prepare rational coefficients only for edges actually probed.
  let exactEdges:
    | Array<ReturnType<typeof prepareExactSegment> | undefined>
    | undefined;
  for (let i: number = 0; i < count; ++i) {
    const j: number = i + 1 === count ? 0 : i + 1;
    const ex: number = x[j]! - x[i]!;
    const ez: number = z[j]! - z[i]!;
    dx[i] = ex;
    dz[i] = ez;
    const size: number = Math.max(Math.abs(ex), Math.abs(ez));
    if (size >= 1e-150 && size <= 1e150) lenSq[i] = ex * ex + ez * ez;
  }
  return (point: IAutoMovieVector3): number => {
    const px: number = point.x;
    const pz: number = point.z;
    const maxCoord: number = Math.max(reach, Math.abs(px), Math.abs(pz));
    const pad: number = 2 * nestedCoordinateRounding(maxCoord);
    let inside: boolean = true;
    let bestSq: number = Infinity;
    let bestVx: number = 0;
    let bestVz: number = 0;
    let exactX: IMotionKeyFraction | undefined;
    let exactZ: IMotionKeyFraction | undefined;
    let extreme: IMotionKeyFraction | undefined;
    for (let i: number = 0; i < count; ++i) {
      const j: number = i + 1 === count ? 0 : i + 1;
      // A closest point on a convex boundary belongs to a facing edge.
      // Use the unpadded sign for pruning, even after finding an exterior edge.
      const from: number = clockwise ? j : i;
      const to: number = clockwise ? i : j;
      if (side(from, to, px, pz) >= 0) continue;
      if (inside && side(from, to, px, pz, pad) < 0) inside = false;
      if (lenSq[i]! > 0 && maxCoord <= 1e150) {
        const rx: number = px - x[i]!;
        const rz: number = pz - z[i]!;
        const ex: number = dx[i]!;
        const ez: number = dz[i]!;
        const t: number = segmentShare(rx * ex + rz * ez, lenSq[i]!);
        const vx: number = t === 1 ? px - x[j]! : rx - t * ex;
        const vz: number = t === 1 ? pz - z[j]! : rz - t * ez;
        const squared: number = vx * vx + vz * vz;
        // A normal edge can still have a residual whose square vanishes.
        if (squared >= ORDINARY_MIN) {
          if (squared < bestSq) {
            bestSq = squared;
            bestVx = vx;
            bestVz = vz;
          }
          continue;
        }
      }
      exactEdges ??= new Array<ReturnType<typeof prepareExactSegment> | undefined>(count);
      exactEdges[i] ??= prepareExactSegment(x[i]!, z[i]!, x[j]!, z[j]!);
      const distance: ReturnType<typeof prepareExactSegment> = exactEdges[i]!;

      exactX ??= toMotionKeyFraction(px);
      exactZ ??= toMotionKeyFraction(pz);
      const candidate: IMotionKeyFraction = distance(exactX, exactZ);
      if (extreme === undefined || compareMotionKeyFractions(candidate, extreme) < 0)
        extreme = candidate;
    }
    if (inside) return 0;
    if (extreme === undefined) return hypotBinary64(bestVx, bestVz);
    if (bestSq < Infinity) {
      const candidate: IMotionKeyFraction = squaredOffset(toMotionKeyFraction(bestVx), toMotionKeyFraction(bestVz));
      if (compareMotionKeyFractions(candidate, extreme) < 0) extreme = candidate;
    }
    return sqrtMotionKeyFraction(extreme, 0);
  };
}

/** Compare extreme edge distances before taking a single rounded square root. */
function squaredOffset(x: IMotionKeyFraction, z: IMotionKeyFraction): IMotionKeyFraction {
  return addMotionKeyFractions(multiplyMotionKeyFractions(x, x), multiplyMotionKeyFractions(z, z));
}

/** Avoid overflow or loss of the segment's squared length and projection. */
function prepareExactSegment(
  ax: number, az: number, bx: number, bz: number,
): (px: IMotionKeyFraction, pz: IMotionKeyFraction) => IMotionKeyFraction {
  const x: IMotionKeyFraction = toMotionKeyFraction(ax);
  const z: IMotionKeyFraction = toMotionKeyFraction(az);
  const endX: IMotionKeyFraction = toMotionKeyFraction(bx);
  const endZ: IMotionKeyFraction = toMotionKeyFraction(bz);
  const dx: IMotionKeyFraction = subtractMotionKeyFractions(endX, x);
  const dz: IMotionKeyFraction = subtractMotionKeyFractions(endZ, z);
  const length: IMotionKeyFraction = squaredOffset(dx, dz);
  return (px: IMotionKeyFraction, pz: IMotionKeyFraction): IMotionKeyFraction => {
    const rx: IMotionKeyFraction = subtractMotionKeyFractions(px, x);
    const rz: IMotionKeyFraction = subtractMotionKeyFractions(pz, z);
    const dot: IMotionKeyFraction = addMotionKeyFractions(multiplyMotionKeyFractions(rx, dx), multiplyMotionKeyFractions(rz, dz));
    if (dot.numerator <= 0n) return squaredOffset(rx, rz);
    if (compareMotionKeyFractions(dot, length) >= 0)
      return squaredOffset(subtractMotionKeyFractions(px, endX), subtractMotionKeyFractions(pz, endZ));
    const cross: IMotionKeyFraction = subtractMotionKeyFractions(multiplyMotionKeyFractions(rx, dz), multiplyMotionKeyFractions(rz, dx));
    return divideMotionKeyFractions(multiplyMotionKeyFractions(cross, cross), length);
  };
}
