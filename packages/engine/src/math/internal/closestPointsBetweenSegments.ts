import type {
  IAutoMovieClosestSegmentPoints,
  IAutoMovieVector3,
} from "@automovie/interface";

import { clampUnitInterval } from "./clampUnitInterval";
import { overflowsBinary64 } from "./overflowsBinary64";

/*
 * Closest witnesses on bounded segments in one metre coordinate frame. Inputs
 * are unchanged; each result owns its points. segmentSegmentDistance consumes
 * this same calculation, including its precision and failure contract.
 *
 * Minimise |r+s_u-t_v| over [0,1]^2. The four boundary minima and the minimum
 * on the clipped stationary line u.(r+s_u-t_v)=0 contain a global minimiser. On
 * that line the residual is affine: project its origin onto that residual
 * segment without dividing by |u|^2*|v|^2-(u.v)^2. This avoids cancellation and
 * the absolute parallel threshold that lost small interior closest pairs. The
 * constrained-quadratic construction follows Eberly, Robust Computation of
 * Distance Between Line Segments (2023), sections 2 and 4; here the clipped
 * stationary line is minimised by its residual segment directly.
 *
 * Local differences are scaled by their largest component before dot products.
 * Math.hypot retains tiny residual lengths without squaring them to zero. Exact
 * zero-length segments remain points. Overflowed
 * differences, a nonzero span whose scaled squared length underflows, or an
 * unrepresentable witness distance refuse rather than fabricate separation.
 * Binary64 witnesses still round: this is not an exact contact predicate or a
 * certified distance lower bound. Callers own their precision allowance and
 * represented-output verification. Equal computed residual distances choose the
 * lowest first-segment parameter, then the lowest second parameter. Reversing a
 * segment changes that canonical orientation on a nonunique minimum; it does
 * not change the separation.
 * ://www.geometrictools.com/Documentation/DistanceLine3Line3.pdf (modified September 21, 2023), sections 2 and 4.
 * @see https://www.geometrictools.com/Documentation/DistanceLine3Line3.pdf (modified September 21, 2023), sections 2 and 4.
 */
export function closestPointsBetweenSegments(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
  d: IAutoMovieVector3,
): IAutoMovieClosestSegmentPoints {
  if (!solve(a, b, c, d))
    return { pointA: { ...a }, pointB: { ...c }, distance: 0 };
  const s: number = bestS;
  const t: number = bestT;
  const pointA: IAutoMovieVector3 = {
    x: a.x + (b.x - a.x) * s,
    y: a.y + (b.y - a.y) * s,
    z: a.z + (b.z - a.z) * s,
  };
  const pointB: IAutoMovieVector3 = {
    x: c.x + (d.x - c.x) * t,
    y: c.y + (d.y - c.y) * t,
    z: c.z + (d.z - c.z) * t,
  };
  const distance: number = Math.hypot(
    pointA.x - pointB.x,
    pointA.y - pointB.y,
    pointA.z - pointB.z,
  );
  if (overflowsBinary64(distance))
    throw new Error("Segment proximity cannot represent its witness distance.");
  return { pointA, pointB, distance };
}

/*
 * The square of the distance between the same witnesses, without their points
 * or the square root: FCL's `closestPtSegmentSegment` returns the squared
 * distance too (FCL ae86ecd, `capsule_capsule-inl.h`).
 */
export function closestSegmentDistanceSquared(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
  d: IAutoMovieVector3,
): number {
  if (!solve(a, b, c, d)) return 0;
  const x: number = a.x + (b.x - a.x) * bestS - (c.x + (d.x - c.x) * bestT);
  const y: number = a.y + (b.y - a.y) * bestS - (c.y + (d.y - c.y) * bestT);
  const z: number = a.z + (b.z - a.z) * bestS - (c.z + (d.z - c.z) * bestT);
  return x * x + y * y + z * z;
}

/*
 * Leave the closest pair's parameters in `bestS` and `bestT`. False when every
 * difference is zero, so the segments are one point.
 */
function solve(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
  d: IAutoMovieVector3,
): boolean {
  const rawUx: number = b.x - a.x;
  const rawUy: number = b.y - a.y;
  const rawUz: number = b.z - a.z;
  const rawVx: number = d.x - c.x;
  const rawVy: number = d.y - c.y;
  const rawVz: number = d.z - c.z;
  const rawRx: number = a.x - c.x;
  const rawRy: number = a.y - c.y;
  const rawRz: number = a.z - c.z;
  const scale: number = Math.max(
    Math.abs(rawUx),
    Math.abs(rawUy),
    Math.abs(rawUz),
    Math.abs(rawVx),
    Math.abs(rawVy),
    Math.abs(rawVz),
    Math.abs(rawRx),
    Math.abs(rawRy),
    Math.abs(rawRz),
  );
  // The differences also determine the scale. Inspect them separately only
  // when a NaN could hide an overflow in another component.
  if (
    scale === Infinity ||
    (Number.isNaN(scale) &&
      [rawUx, rawUy, rawUz, rawVx, rawVy, rawVz, rawRx, rawRy, rawRz].some(
        overflowsBinary64,
      ))
  )
    throw new Error("Segment proximity coordinates or differences overflow.");
  if (scale === 0) {
    bestS = 0;
    bestT = 0;
    return false;
  }
  // Scalars throughout, as FCL's `closestPtSegmentSegment` keeps them (FCL
  // ae86ecd, `capsule_capsule-inl.h`): one call allocates only its result.
  ux = rawUx / scale;
  uy = rawUy / scale;
  uz = rawUz / scale;
  vx = rawVx / scale;
  vy = rawVy / scale;
  vz = rawVz / scale;
  rx = rawRx / scale;
  ry = rawRy / scale;
  rz = rawRz / scale;
  const A: number = ux * ux + uy * uy + uz * uz,
    B: number = ux * vx + uy * vy + uz * vz,
    E: number = vx * vx + vy * vy + vz * vz;
  const C: number = ux * rx + uy * ry + uz * rz,
    F: number = vx * rx + vy * ry + vz * rz;
  if (
    (A === 0 && Math.hypot(rawUx, rawUy, rawUz) > 0) ||
    (E === 0 && Math.hypot(rawVx, rawVy, rawVz) > 0)
  )
    throw new Error(
      "Segment proximity cannot represent a nonzero scaled span.",
    );
  bestS = 0;
  bestT = 0;
  best = Math.hypot(rx, ry, rz);
  if (A > 0 || E > 0) {
    if (E > 0) {
      offer(0, clampUnitInterval(F / E));
      offer(1, clampUnitInterval((F + B) / E));
    }
    if (A > 0) {
      offer(clampUnitInterval(-C / A), 0);
      offer(clampUnitInterval((B - C) / A), 1);
    }
    if (A > 0 && E > 0) {
      if (B === 0) offer(clampUnitInterval(-C / A), clampUnitInterval(F / E));
      else {
        const first: number = C / B,
          last: number = (C + A) / B;
        const low: number = Math.max(0, Math.min(first, last));
        const high: number = Math.min(1, Math.max(first, last));
        if (low <= high) {
          const s0: number = clampUnitInterval((B * low - C) / A);
          const s1: number = clampUnitInterval((B * high - C) / A);
          const qx: number = rx + ux * s0 - vx * low;
          const qy: number = ry + uy * s0 - vy * low;
          const qz: number = rz + uz * s0 - vz * low;
          const ds: number = s1 - s0;
          const dt: number = high - low;
          const dx: number = ux * ds - vx * dt;
          const dy: number = uy * ds - vy * dt;
          const dz: number = uz * ds - vz * dt;
          const length: number = Math.hypot(dx, dy, dz);
          if (length > 0) {
            const ex: number = dx / length;
            const ey: number = dy / length;
            const ez: number = dz / length;
            const fraction: number = clampUnitInterval(
              -(qx * ex + qy * ey + qz * ez) / length,
            );
            offer(s0 + fraction * (s1 - s0), low + fraction * (high - low));
          }
        }
      }
    }
  }
  return true;
}

/*
 * One call's scaled differences and its best pair so far. The kernel calls
 * nothing that could call it again, so one set serves every call.
 */
let ux: number = 0;
let uy: number = 0;
let uz: number = 0;
let vx: number = 0;
let vy: number = 0;
let vz: number = 0;
let rx: number = 0;
let ry: number = 0;
let rz: number = 0;
let bestS: number = 0;
let bestT: number = 0;
let best: number = 0;

/*
 * Offer a parameter pair: keep it where its residual is shorter, or equal with
 * a lower first, then second, parameter.
 */
function offer(alongA: number, alongB: number): void {
  // Clamped boundaries can offer the same pair as the current minimum.
  if (alongA === bestS && alongB === bestT) return;
  const distance: number = Math.hypot(
    rx + ux * alongA - vx * alongB,
    ry + uy * alongA - vy * alongB,
    rz + uz * alongA - vz * alongB,
  );
  if (
    distance < best ||
    (distance === best &&
      (alongA < bestS || (alongA === bestS && alongB < bestT)))
  ) {
    best = distance;
    bestS = alongA;
    bestT = alongB;
  }
}