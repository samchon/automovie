import type { IAutoMovieVector3 } from "@automovie/interface";

import { finiteBinary64Grid } from "../../binary64/finiteBinary64Grid";
import { roundMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";
import type { IPhysicalShapeRaySpan } from "./IPhysicalShapeRaySpan";

interface IPlane {
  readonly normal: IAutoMovieVector3;
  readonly offset: number;
}

/**
 * Intersect a line with the convex solid inside a set of planes, by clipping
 * the line at each plane (Cyrus and Beck 1978).
 *
 * @param planes Outward unit normals with their distances from the origin.
 */
export function spanPlanes(
  from: IAutoMovieVector3,
  along: IAutoMovieVector3,
  planes: readonly IPlane[],
  reach: number = Infinity,
  refine: boolean = false,
  line?: readonly bigint[],
): IPhysicalShapeRaySpan | undefined {
  if (refine || line) return exactSpan(from, along, planes, reach, line);
  let enter: number = -Infinity;
  let leave: number = Infinity;
  let normal: IAutoMovieVector3 | undefined;
  let enterError: number = 0;
  let leaveError: number = 0;
  for (const plane of planes) {
    const { x, y, z } = plane.normal;
    const vx: number = x * along.x, vy: number = y * along.y, vz: number = z * along.z;
    const px: number = x * from.x, py: number = y * from.y, pz: number = z * from.z;
    const rate: number = vx + vy + vz;
    const room: number = plane.offset - (px + py + pz);
    // A product, two sums and the offset subtraction act on at most
    // four terms. The absolute bounds also cover gradual underflow.
    const roomError: number = 16 * (Number.EPSILON * Math.max(
      Math.abs(px), Math.abs(py), Math.abs(pz), Math.abs(plane.offset),
    ) + Number.MIN_VALUE);
    if (Math.abs(room) <= roomError || Math.abs(room) === Infinity)
      return exactSpan(from, along, planes, reach);
    if ((x === 0 || along.x === 0) && (y === 0 || along.y === 0) && (z === 0 || along.z === 0)) {
      if (room < 0) return undefined;
      continue;
    }
    const rateError: number = 8 * (Number.EPSILON * Math.max(
      Math.abs(vx), Math.abs(vy), Math.abs(vz),
    ) + Number.MIN_VALUE);
    const magnitude: number = Math.abs(rate);
    if (magnitude <= 2 * rateError) return exactSpan(from, along, planes, reach);
    const time: number = room / rate;
    // The exact divisor is at least half the computed magnitude.
    const error: number = 4 * ((roomError + Math.abs(time) * rateError) / magnitude +
      Math.abs(time) * Number.EPSILON + Number.MIN_VALUE);
    if (error === Infinity || Math.abs(time - enter) <= error + enterError ||
        Math.abs(time - leave) <= error + leaveError)
      return exactSpan(from, along, planes, reach);
    if (rate > 0) {
      if (time < leave) {
        leave = time;
        leaveError = error;
      }
    } else if (time > enter) {
      enter = time;
      enterError = error;
      normal = plane.normal;
    }
    if (enter > leave) return undefined;
  }
  if (!normal) return undefined;
  if (Math.abs(enter - reach) <= enterError || Math.abs(leave) <= leaveError ||
      Math.abs(enter) <= enterError)
    return exactSpan(from, along, planes, reach);
  return enter > reach ? undefined : { enter, leave, normal, error: enterError };
}

/** Compare rational crossings before rounding the two surviving endpoints. */
function exactSpan(
  from: IAutoMovieVector3,
  along: IAutoMovieVector3,
  planes: readonly IPlane[],
  reach: number,
  line?: readonly bigint[],
): IPhysicalShapeRaySpan | undefined {
  let lo: bigint = 0n, lowScale: bigint = 0n;
  let hi: bigint = 0n, highScale: bigint = 0n;
  let normal: IAutoMovieVector3 | undefined;
  const ray = line ?? finiteBinary64Grid([from.x, from.y, from.z, along.x, along.y, along.z, 1]);
  for (const plane of planes) {
    const { x, y, z } = plane.normal;
    const g: bigint[] = finiteBinary64Grid([x, y, z, plane.offset]);
    const rate: bigint = g[0]! * ray[3]! + g[1]! * ray[4]! + g[2]! * ray[5]!;
    const room: bigint = g[3]! * ray[6]! - g[0]! * ray[0]! - g[1]! * ray[1]! - g[2]! * ray[2]!;
    if (rate === 0n) {
      if (room < 0n) return undefined;
    } else if (rate > 0n) {
      if (highScale === 0n || room * highScale < hi * rate) {
        hi = room;
        highScale = rate;
      }
    } else if (lowScale === 0n || -room * lowScale > lo * -rate) {
      lo = -room;
      lowScale = -rate;
      normal = plane.normal;
    }
    if (lo * highScale > hi * lowScale) return undefined;
  }
  if (!normal) return undefined;
  if (reach !== Infinity) {
    const [limit, unit] = finiteBinary64Grid([reach, 1]);
    if (lo * unit! > limit! * lowScale) return undefined;
  }
  return {
    enter: roundMotionKeyFraction({ numerator: lo, denominator: lowScale }),
    entry: { squared: 0n, radius: -lo, denominator: lowScale, scale: 0 },
    leave: highScale === 0n ? Infinity : roundMotionKeyFraction({ numerator: hi, denominator: highScale }),
    normal,
    ...(hi < 0n && { behind: true }),
  };
}
