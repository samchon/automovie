import type { IAutoMovieVector3 } from "@automovie/interface";

import { finiteBinary64Grid } from "../../binary64/finiteBinary64Grid";
import { roundMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";
import type { INearRay } from "./INearRay";
import type { IPhysicalShapeRaySpan } from "./IPhysicalShapeRaySpan";
import type { IRayLine } from "./IRayLine";

interface IPlane {
  readonly normal: IAutoMovieVector3;
  readonly offset: number;
}

/**
 * Intersect a line with the convex solid inside a set of planes, by clipping
 * the line at each plane (Cyrus and Beck 1978).
 *
 * Where rounding could change a comparison, the planes that can still bound the
 * interval are compared on integers.
 *
 * @param planes Outward unit normals with their distances from the origin.
 */
export function spanPlanes(
  from: IAutoMovieVector3,
  along: IAutoMovieVector3,
  planes: readonly IPlane[],
  reach: number = Infinity,
  refine: boolean = false,
  line?: IRayLine,
): IPhysicalShapeRaySpan | undefined {
  if (refine || line) return decided();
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
    const slack: number = roomError(px, py, pz, plane.offset);
    if (Math.abs(room) <= slack || Math.abs(room) === Infinity) return decided();
    if ((x === 0 || along.x === 0) && (y === 0 || along.y === 0) && (z === 0 || along.z === 0)) {
      if (room < 0) return undefined;
      continue;
    }
    const drift: number = rateError(vx, vy, vz);
    const magnitude: number = Math.abs(rate);
    if (magnitude <= 2 * drift) return decided();
    const time: number = room / rate;
    const error: number = timeError(time, magnitude, slack, drift);
    if (error === Infinity || Math.abs(time - enter) <= error + enterError ||
        Math.abs(time - leave) <= error + leaveError)
      return decided();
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
    return decided();
  return enter > reach ? undefined : { enter, leave, normal, error: enterError };

  /** Compare on integers the planes that rounded numbers cannot rule out. */
  function decided(): IPhysicalShapeRaySpan | undefined {
    const near: INearRay | undefined = line ? line.near : { from, along, fromError: 0, alongError: 0 };
    const open: readonly IPlane[] | undefined = near ? openPlanes(near, planes, reach) : planes;
    return open && exactSpan(
      line ? line.grid() : finiteBinary64Grid([from.x, from.y, from.z, along.x, along.y, along.z, 1]),
      open,
      reach,
    );
  }
}

/**
 * The planes that can hold the last entry or the first exit, in their order.
 *
 * Each crossing is enclosed by its rounded time and error. A plane whose latest entry
 * is before another's earliest cannot be the last one entered, and likewise for exits.
 * A plane whose rate has no certain sign stays.
 *
 * @returns Undefined where the line is certain to miss the solid or to enter it past
 *   the reach.
 */
function openPlanes(
  { from, along, fromError, alongError }: INearRay,
  planes: readonly IPlane[],
  reach: number,
): readonly IPlane[] | undefined {
  let enter: number = -Infinity;
  let leave: number = Infinity;
  // The earliest an exit can be and the latest an entry can be, unlimited for the other kind.
  const earliest: number[] = [];
  const latest: number[] = [];
  for (const { normal: { x, y, z }, offset } of planes) {
    const vx: number = x * along.x, vy: number = y * along.y, vz: number = z * along.z;
    const px: number = x * from.x, py: number = y * from.y, pz: number = z * from.z;
    const rate: number = vx + vy + vz;
    const magnitude: number = Math.abs(rate);
    // The line's own error counts once per coordinate of the normal, with room to round.
    const size: number = 2 * (Math.abs(x) + Math.abs(y) + Math.abs(z));
    const drift: number = rateError(vx, vy, vz) + size * alongError;
    let low: number = -Infinity;
    let high: number = Infinity;
    if (magnitude > 2 * drift && magnitude < Infinity) {
      const time: number = (offset - (px + py + pz)) / rate;
      const slack: number = roomError(px, py, pz, offset) + size * fromError;
      const error: number = timeError(time, magnitude, slack, drift);
      if (error < Infinity) {
        if (rate > 0) {
          low = time - error;
          leave = Math.min(leave, time + error);
        } else {
          high = time + error;
          enter = Math.max(enter, time - error);
        }
      }
    }
    earliest.push(low);
    latest.push(high);
  }
  if (enter > leave || enter > reach) return undefined;
  return planes.filter((_, i) => latest[i]! >= enter && earliest[i]! <= leave);
}

/**
 * Bound the rounding of a plane's offset less three products.
 *
 * A product, two sums and the offset subtraction act on at most four terms. The
 * absolute part also covers gradual underflow.
 */
function roomError(px: number, py: number, pz: number, offset: number): number {
  return 16 * (Number.EPSILON *
    Math.max(Math.abs(px), Math.abs(py), Math.abs(pz), Math.abs(offset)) + Number.MIN_VALUE);
}

/** Bound the rounding of the sum of three products. */
function rateError(vx: number, vy: number, vz: number): number {
  return 8 * (Number.EPSILON *
    Math.max(Math.abs(vx), Math.abs(vy), Math.abs(vz)) + Number.MIN_VALUE);
}

/**
 * Bound the error of a crossing from the errors of its room and its rate.
 *
 * The rate is over twice its error, so the exact divisor is at least half the
 * computed magnitude.
 */
function timeError(time: number, magnitude: number, room: number, rate: number): number {
  return 4 * ((room + Math.abs(time) * rate) / magnitude +
    Math.abs(time) * Number.EPSILON + Number.MIN_VALUE);
}

/** Compare rational crossings before rounding the two surviving endpoints. */
function exactSpan(
  ray: readonly bigint[],
  planes: readonly IPlane[],
  reach: number,
): IPhysicalShapeRaySpan | undefined {
  let lo: bigint = 0n, lowScale: bigint = 0n;
  let hi: bigint = 0n, highScale: bigint = 0n;
  let normal: IAutoMovieVector3 | undefined;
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
