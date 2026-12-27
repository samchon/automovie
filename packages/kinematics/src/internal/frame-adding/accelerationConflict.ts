import {
  AutoMovieGeometryMath,
  AutoMovieGeometryOutwardIntervalOperations as Interval,
} from "@automovie/geometry";

import type { IAccelerationKey } from "./IAccelerationKey";

type Range = Interval.IOutwardInterval;

/** What the test reads of a key, whatever stated or solved it. */
type Key = Pick<IAccelerationKey, "second" | "time" | "value" | "tolerance" | "rate">;

const {
  pointOutwardInterval: point,
  addOutwardIntervals: add,
  multiplyOutwardIntervals: times,
  divideOutwardIntervals: divide,
} = Interval;

/** A strict separation in position or in rate, in the units of the coordinate. */
interface IConflict {
  readonly bound: "rate change" | "displacement" | "secants";
  readonly required: number;
  readonly allowed: number;
  /** A lower bound on all possible durations, when independently established. */
  readonly least: number | null;
}

/**
 * Test a continuous velocity with bounded absolute acceleration.
 *
 * Integrate the smaller of u + At and v + A(h - t), and its lower counterpart.
 * The two areas differ from h(u + v)/2 by (A²h² - (v - u)²)/(4A).
 * An event has no interior. An uncertain duration touching zero or an unrepresentable
 * enclosure gives no proof. Passing either test does not establish feasibility.
 */
export function accelerationConflict(
  left: Key,
  right: Key,
  maximum: number,
  middle?: Key,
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
    if (denominator[0] <= 0 || times(denominator, point(required))[0] <= allowance[1]) return null;
    const allowed: number = divide(allowance, denominator)[1];
    if (required <= allowed) return null;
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
