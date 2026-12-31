import {
  AutoMovieGeometryMath,
  AutoMovieGeometryOutwardIntervalOperations,
} from "@automovie/geometry";

import type { IAccelerationKey } from "./IAccelerationKey";

type Range = AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval;

/** What the test reads of a key, whatever stated or solved it. */
type Key = Pick<IAccelerationKey, "second" | "time" | "value" | "tolerance" | "rate">;

const {
  pointOutwardInterval: point,
  addOutwardIntervals: add,
  multiplyOutwardIntervals: times,
  divideOutwardIntervals: divide,
} = AutoMovieGeometryOutwardIntervalOperations;

/** A strict separation in position or in rate, in the units of the coordinate. */
interface IConflict {
  readonly bound: "rate change" | "displacement" | "secants";
  readonly required: number;
  readonly allowed: number;
  /** A lower bound on all possible durations, when independently established. */
  readonly least: number | null;
}

/**
 * Test a continuous velocity with bounded absolute acceleration and optional speed cap.
 *
 * Integrate the smaller of u + At and v + A(h - t) (capped at +V when `speed` is finite),
 * and its lower counterpart. Without a speed cap the two areas differ from h(u + v)/2 by
 * (A²h² - (v - u)²)/(4A); with speed cap V, a peak above V saturates to the trapezoid
 * V*h - ((V - u)² + (V - v)²)/(2A). Because max reach is convex in h and min reach is
 * concave in h, evaluating at both endpoints of the duration interval encloses the whole
 * interval cleanly.
 * An event has no interior. An uncertain duration touching zero or an unrepresentable
 * enclosure gives no proof. Passing either test does not establish feasibility.
 */
export function accelerationConflict(
  left: Key,
  right: Key,
  maximum: number,
  middle?: Key,
  speed?: number,
): IConflict | null {
  if (right.second <= left.second || maximum < 0 || maximum === Infinity) return null;
  try {
    const a: Range = point(maximum);
    const h: Range = duration(left, right);
    if (h[0] <= 0) return null;
    if (middle !== undefined) {
      const first: Range = duration(left, middle);
      const last: Range = duration(middle, right);
      if (first[0] <= 0 || last[0] <= 0) return null;
      const before: Range = divide(travel(left, middle), first);
      const after: Range = divide(travel(middle, right), last);
      // The means differ by at most the acceleration times the distance
      // between the centres of the two adjoining intervals.
      const required: number = magnitude(minus(after, before));
      const allowed: number = times(times(a, h), point(0.5))[1];
      return required > allowed ? { bound: "secants", required, allowed, least: null } : null;
    }
    if (left.rate === null || right.rate === null) return null;
    const u: Range = point(left.rate);
    const v: Range = point(right.rate);
    const hasSpeed: boolean = speed !== undefined && speed >= 0 && speed < Infinity;
    if (hasSpeed && (Math.abs(left.rate) > speed! || Math.abs(right.rate) > speed!))
      return {
        bound: "rate change",
        required: Math.max(Math.abs(left.rate), Math.abs(right.rate)),
        allowed: speed!,
        least: null,
      };
    const change: number = magnitude(minus(v, u));
    const reach: Range = times(a, h);
    if (change > reach[1])
      return {
        bound: "rate change", required: change, allowed: reach[1],
        least: maximum === 0 ? null : divide(point(change), a)[0],
      };
    const distance: Range = travel(left, right);
    const mean: Range = times(add(u, v), point(0.5));
    const required: number = magnitude(minus(distance, times(mean, h)));
    if (maximum === 0)
      return required > 0 ? { bound: "displacement", required, allowed: 0, least: null } : null;
    const allowance: Range = minus(times(reach, reach), times(point(change), point(change)));
    const denominator: Range = times(point(4), a);
    const uncappedMiss: boolean =
      denominator[0] > 0 && times(denominator, point(required))[0] > allowance[1];
    if (uncappedMiss) {
      const allowed: number = divide(allowance, denominator)[1];
      if (required > allowed) {
        // Every duration must also satisfy D <= p*h + A*h²/4, where p
        // bounds the mean endpoint velocity in the direction of travel.
        // Use the positive root of this weaker, monotone condition only.
        // Fixed nonzero rates can leave gaps in the actual set of durations.
        const d: number = magnitude(distance);
        let least: number | null = null;
        if (d > 0) {
          const p: Range = point(Math.max(0, distance[0] > 0 ? mean[1] : -mean[0]));
          const square: Range = add(times(p, p), times(a, point(d)));
          const upper: number = AutoMovieGeometryMath.adjacentFloat64(Math.sqrt(square[1]), true);
          const divisor: Range = add(p, point(upper));
          if (divisor[0] > 0)
            least = divide(times(point(2), point(d)), divisor)[0];
        }
        return { bound: "displacement", required, allowed, least };
      }
    }
    if (!hasSpeed) return null;
    const s: Range = point(speed!);
    const twoA: Range = times(point(2), a);
    const twoV: Range = times(point(2), s);
    const upperBoundAt = (uVal: number, vVal: number, dt: number): number => {
      const uR: Range = point(uVal);
      const vR: Range = point(vVal);
      const dtR: Range = point(dt);
      const sumR: Range = add(uR, vR);
      const diffR: Range = minus(vR, uR);
      const dtReach: Range = times(a, dtR);
      const tri: Range = add(
        times(times(sumR, point(0.5)), dtR),
        divide(minus(times(dtReach, dtReach), times(diffR, diffR)), denominator),
      );
      const peakNum: Range = add(sumR, dtReach);
      if (peakNum[0] >= twoV[1]) {
        const du: Range = minus(s, uR);
        const dv: Range = minus(s, vR);
        const penalty: Range = divide(add(times(du, du), times(dv, dv)), twoA);
        const trap: Range = minus(times(s, dtR), penalty);
        return Math.min(tri[1], trap[1]);
      }
      return tri[1];
    };
    const maxReach: number = Math.max(
      upperBoundAt(left.rate, right.rate, h[0]),
      upperBoundAt(left.rate, right.rate, h[1]),
    );
    if (distance[0] > maxReach) {
      let least: number | null = null;
      if (speed! > 0 && left.rate + right.rate >= 0) {
        const du: Range = minus(s, u);
        const dv: Range = minus(s, v);
        const penalty: Range = divide(add(times(du, du), times(dv, dv)), twoA);
        const hTrans: Range = divide(minus(twoV, add(u, v)), a);
        const dTrans: Range = minus(times(s, hTrans), penalty);
        if (distance[0] > dTrans[1])
          least = divide(add(point(distance[0]), penalty), s)[0];
      }
      const req: number = distance[0] > 0
        ? distance[0]
        : minus(distance, times(mean, h))[0];
      const allow: number = distance[0] > 0
        ? maxReach
        : minus(point(maxReach), times(mean, h))[1];
      return { bound: "displacement", required: req, allowed: allow, least };
    }
    const minReach: number = -Math.max(
      upperBoundAt(-left.rate, -right.rate, h[0]),
      upperBoundAt(-left.rate, -right.rate, h[1]),
    );
    if (distance[1] < minReach) {
      let least: number | null = null;
      if (speed! > 0 && left.rate + right.rate <= 0) {
        const du: Range = add(s, u);
        const dv: Range = add(s, v);
        const penalty: Range = divide(add(times(du, du), times(dv, dv)), twoA);
        const hTrans: Range = divide(add(twoV, add(u, v)), a);
        const dTrans: Range = minus(times(s, hTrans), penalty);
        if (-distance[1] > dTrans[1])
          least = divide(add(point(-distance[1]), penalty), s)[0];
      }
      const req: number = distance[1] < 0
        ? -distance[1]
        : minus(times(mean, h), distance)[0];
      const allow: number = distance[1] < 0
        ? -minReach
        : minus(times(mean, h), point(minReach))[1];
      return { bound: "displacement", required: req, allowed: allow, least };
    }
    return null;
  } catch {
    // The outward operation cannot represent a finite endpoint.
    return null;
  }
}

function minus(a: Range, b: Range): Range {
  return add(a, [-b[1], -b[0]]);
}

function magnitude([low, high]: Range): number {
  return Math.max(0, low, -high);
}

function duration(a: Key, b: Key): Range {
  // Subtract the common epoch before widening either endpoint.
  return add(minus(point(b.second), point(a.second)), add([-a.time, a.time], [-b.time, b.time]));
}

function travel(a: Key, b: Key): Range {
  return add(minus(point(b.value), point(a.value)), add([-a.tolerance, a.tolerance], [-b.tolerance, b.tolerance]));
}
