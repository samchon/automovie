import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { ISingleGate } from "./ISingleGate";
import type { ISinglePlacement } from "./ISinglePlacement";

/**
 * Place a camera of fixed rotation so that the points touch the gate's upper
 * and lower edges and are centred on its column in the picture.
 *
 * Each edge is a plane moved to its limiting point. The two planes meet at the
 * camera's height and depth, whatever the depths of the points are. The outer
 * points in the picture then depend on the sideways place, so that place is the
 * root of a function which falls strictly and is linear while the same two
 * points stay outermost.
 *
 * @reference [Gaffer](https://github.com/GafferHQ/gaffer): the planes of a frame moved
 * to their limiting points
 */
export function fitSingle(
  input: Pick<ISinglePlacement, "points" | "projection">,
  gate: ISingleGate,
  work?: IAutoMovieWorkObserver,
): IAutoMovieResolvedCamera | null {
  const { points, projection: p } = input;
  const { rotation, inverse, upper, lower, centre } = gate;
  const count: number = points.length;
  if (count < 2) return null;
  const base: IAutoMovieVector3 = points[0]!;
  const bx: number = base.x;
  const by: number = base.y;
  const bz: number = base.z;
  // Precompute the 3x3 rotation matrix of `inverse` once for all points.
  const qx: number = inverse.x;
  const qy: number = inverse.y;
  const qz: number = inverse.z;
  const qw: number = inverse.w;
  const xx: number = qx * qx;
  const yy: number = qy * qy;
  const zz: number = qz * qz;
  const xy: number = qx * qy;
  const xz: number = qx * qz;
  const yz: number = qy * qz;
  const wx: number = qw * qx;
  const wy: number = qw * qy;
  const wz: number = qw * qz;
  const m00: number = 1 - 2 * (yy + zz);
  const m01: number = 2 * (xy - wz);
  const m02: number = 2 * (xz + wy);
  const m10: number = 2 * (xy + wz);
  const m11: number = 1 - 2 * (xx + zz);
  const m12: number = 2 * (yz - wx);
  const m20: number = 2 * (xz - wy);
  const m21: number = 2 * (yz + wx);
  const m22: number = 1 - 2 * (xx + yy);
  let releasePools: (() => void) | undefined;
  let releaseColumns: (() => void) | undefined;
  const release: (() => void) | undefined = work?.reserve(2 * count * Float64Array.BYTES_PER_ELEMENT);
  try {
    const localX: Float64Array = new Float64Array(count);
    const localZ: Float64Array = new Float64Array(count);
    work?.debit("operations", count - 1);
    work?.debit("traversed", 2 * (count - 1) * Float64Array.BYTES_PER_ELEMENT);
    let high: number = 0;
    let low: number = 0;
    for (let i: number = 1; i < count; ++i) {
      const pt: IAutoMovieVector3 = points[i]!;
      const dx: number = pt.x - bx;
      const dy: number = pt.y - by;
      const dz: number = pt.z - bz;
      const lx: number = m00 * dx + m01 * dy + m02 * dz;
      const ly: number = m10 * dx + m11 * dy + m12 * dz;
      const lz: number = m20 * dx + m21 * dy + m22 * dz;
      localX[i] = lx;
      localZ[i] = lz;
      const h: number = ly + upper * lz;
      const l: number = ly + lower * lz;
      if (h > high) high = h;
      if (l < low) low = l;
    }
    const depth: number = (high - low) / (upper - lower);
    releaseColumns = work?.reserve(2 * count * Float64Array.BYTES_PER_ELEMENT);
    const distances: Float64Array = new Float64Array(count);
    const columns: Float64Array = new Float64Array(count);
    let left: number = Infinity;
    let right: number = -Infinity;
    for (let i: number = 0; i < count; ++i) {
      work?.debit("operations");
      work?.debit("traversed", Float64Array.BYTES_PER_ELEMENT);
      const distance: number = depth - localZ[i]!;
      if (distance < p.near || distance > p.far) return null;
      work?.debit("traversed", 3 * Float64Array.BYTES_PER_ELEMENT);
      distances[i] = distance;
      const col: number = localX[i]! - centre * distance;
      columns[i] = col;
      if (col < left) left = col;
      if (col > right) right = col;
    }

    // Because slope_i(x) = (localX[i] - x) / distances[i] is linear in x, any
    // point strictly dominated by a witness at both bracket endpoints [left, right]
    // cannot be the minimum or maximum anywhere inside [left, right] (2D hull pruning).
    let minPool: Int32Array | null = null;
    let maxPool: Int32Array | null = null;
    let x: number = left / 2 + right / 2;
    while (left < right) {
      work?.debit("operations");
      let first: number;
      let last: number;
      if (minPool === null || maxPool === null) {
        work?.debit("operations", count);
        work?.debit("traversed", 2 * count * Float64Array.BYTES_PER_ELEMENT);
        first = 0;
        last = 0;
        let firstSlope: number = (localX[0]! - x) / distances[0]!;
        let lastSlope: number = firstSlope;
        for (let i: number = 1; i < count; ++i) {
          const slope: number = (localX[i]! - x) / distances[i]!;
          if (slope < firstSlope) {
            first = i;
            firstSlope = slope;
          }
          if (slope > lastSlope) {
            last = i;
            lastSlope = slope;
          }
        }
        if (count > HULL_PRUNE_THRESHOLD) {
          work?.debit("operations", 2 * count + 4);
          work?.debit("traversed", (4 * count + 8) * Float64Array.BYTES_PER_ELEMENT);
          const minL: number = (localX[first]! - left) / distances[first]!;
          const minR: number = (localX[first]! - right) / distances[first]!;
          const maxL: number = (localX[last]! - left) / distances[last]!;
          const maxR: number = (localX[last]! - right) / distances[last]!;
          const nextMin: number[] = [];
          const nextMax: number[] = [];
          for (let i: number = 0; i < count; ++i) {
            const sL: number = (localX[i]! - left) / distances[i]!;
            const sR: number = (localX[i]! - right) / distances[i]!;
            if (sL <= minL || sR <= minR) nextMin.push(i);
            if (sL >= maxL || sR >= maxR) nextMax.push(i);
          }
          const bytes: number = (nextMin.length + nextMax.length) * Int32Array.BYTES_PER_ELEMENT;
          releasePools = work?.reserve(bytes);
          work?.debit("traversed", bytes);
          minPool = Int32Array.from(nextMin);
          maxPool = Int32Array.from(nextMax);
        }
      } else {
        const visits: number = minPool.length + maxPool.length;
        work?.debit("operations", visits);
        work?.debit("traversed", visits * (Int32Array.BYTES_PER_ELEMENT + 2 * Float64Array.BYTES_PER_ELEMENT));
        first = minPool[0]!;
        let firstSlope: number = (localX[first]! - x) / distances[first]!;
        for (let k: number = 1; k < minPool.length; ++k) {
          const i: number = minPool[k]!;
          const slope: number = (localX[i]! - x) / distances[i]!;
          if (slope < firstSlope) {
            first = i;
            firstSlope = slope;
          }
        }
        last = maxPool[0]!;
        let lastSlope: number = (localX[last]! - x) / distances[last]!;
        for (let k: number = 1; k < maxPool.length; ++k) {
          const i: number = maxPool[k]!;
          const slope: number = (localX[i]! - x) / distances[i]!;
          if (slope > lastSlope) {
            last = i;
            lastSlope = slope;
          }
        }
      }
      work?.debit("traversed", 4 * Float64Array.BYTES_PER_ELEMENT);
      const a: number = distances[first]!;
      const b: number = distances[last]!;
      // The weighted form of x_a / a + x_b / b − 2 c = x (1 / a + 1 / b).
      const root: number = (columns[first]! * b + columns[last]! * a) / (a + b);
      if (root === x) break;
      if (root > x) left = x;
      else right = x;
      const middle: number = left / 2 + right / 2;
      if (root > left && root < right) x = root;
      else if (middle > left && middle < right) x = middle;
      else break;
    }
    const offset: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      rotation,
      { x, y: high - upper * depth, z: depth },
    );
    const position: IAutoMovieVector3 = {
      x: bx + offset.x,
      y: by + offset.y,
      z: bz + offset.z,
    };
    // The place of a camera far from its points can overflow.
    return Math.abs(position.x) < Infinity &&
      Math.abs(position.y) < Infinity &&
      Math.abs(position.z) < Infinity
      ? { position, rotation }
      : null;
  } finally {
    releasePools?.();
    releaseColumns?.();
    release?.();
  }
}

/** Point count above which dominated interior points are pruned from the horizontal bracket. */
const HULL_PRUNE_THRESHOLD: number = 8;
