import type {
  IAutoMovieClosestSegmentPoints,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../AutoMovieEngineVector3";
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
  const rawU: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b, a);
  const rawV: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(d, c);
  const rawR: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(a, c);

  const ux: number = rawU.x,
    uy: number = rawU.y,
    uz: number = rawU.z;
  const vx: number = rawV.x,
    vy: number = rawV.y,
    vz: number = rawV.z;
  const rx: number = rawR.x,
    ry: number = rawR.y,
    rz: number = rawR.z;
  const scale: number = Math.max(
    Math.abs(ux),
    Math.abs(uy),
    Math.abs(uz),
    Math.abs(vx),
    Math.abs(vy),
    Math.abs(vz),
    Math.abs(rx),
    Math.abs(ry),
    Math.abs(rz),
  );
  // The differences also determine the scale. Inspect them separately only
  // when a NaN could hide an overflow in another component.
  if (
    scale === Infinity ||
    (Number.isNaN(scale) &&
      [ux, uy, uz, vx, vy, vz, rx, ry, rz].some(overflowsBinary64))
  )
    throw new Error("Segment proximity coordinates or differences overflow.");
  if (scale === 0) return { pointA: { ...a }, pointB: { ...c }, distance: 0 };
  function scaled(p: IAutoMovieVector3): IAutoMovieVector3 {
    return {
      x: p.x / scale,
      y: p.y / scale,
      z: p.z / scale,
    };
  }
  const u: IAutoMovieVector3 = scaled(rawU),
    v: IAutoMovieVector3 = scaled(rawV),
    r: IAutoMovieVector3 = scaled(rawR);
  const A: number = AutoMovieEngineVector3.dot(u, u),
    B: number = AutoMovieEngineVector3.dot(u, v),
    E: number = AutoMovieEngineVector3.dot(v, v);
  const C: number = AutoMovieEngineVector3.dot(u, r),
    F: number = AutoMovieEngineVector3.dot(v, r);
  if (
    (A === 0 && Math.hypot(rawU.x, rawU.y, rawU.z) > 0) ||
    (E === 0 && Math.hypot(rawV.x, rawV.y, rawV.z) > 0)
  )
    throw new Error(
      "Segment proximity cannot represent a nonzero scaled span.",
    );
  let s: number = 0,
    t: number = 0,
    best: number = Math.hypot(r.x, r.y, r.z);
  if (A > 0 || E > 0) {
    const residual: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    function readResidual(alongA: number, alongB: number): void {
      residual.x = r.x + u.x * alongA - v.x * alongB;
      residual.y = r.y + u.y * alongA - v.y * alongB;
      residual.z = r.z + u.z * alongA - v.z * alongB;
    }
    function offer(alongA: number, alongB: number): void {
      // Clamped boundaries can offer the same pair as the current minimum.
      if (alongA === s && alongB === t) return;
      readResidual(alongA, alongB);
      const distance: number = Math.hypot(residual.x, residual.y, residual.z);
      if (
        distance < best ||
        (distance === best && (alongA < s || (alongA === s && alongB < t)))
      ) {
        best = distance;
        s = alongA;
        t = alongB;
      }
    }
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
          readResidual(s0, low);
          const ds: number = s1 - s0;
          const dt: number = high - low;
          const delta: IAutoMovieVector3 = {
            x: u.x * ds - v.x * dt,
            y: u.y * ds - v.y * dt,
            z: u.z * ds - v.z * dt,
          };
          const length: number = Math.hypot(delta.x, delta.y, delta.z);
          if (length > 0) {
            const unit: IAutoMovieVector3 = {
              x: delta.x / length,
              y: delta.y / length,
              z: delta.z / length,
            };
            const fraction: number = clampUnitInterval(
              -AutoMovieEngineVector3.dot(residual, unit) / length,
            );
            offer(s0 + fraction * (s1 - s0), low + fraction * (high - low));
          }
        }
      }
    }
  }
  const pointA: IAutoMovieVector3 = {
    x: a.x + rawU.x * s,
    y: a.y + rawU.y * s,
    z: a.z + rawU.z * s,
  };
  const pointB: IAutoMovieVector3 = {
    x: c.x + rawV.x * t,
    y: c.y + rawV.y * t,
    z: c.z + rawV.z * t,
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
