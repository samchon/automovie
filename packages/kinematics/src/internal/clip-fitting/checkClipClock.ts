import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieTolerance, IAutoMovieVector3 } from "@automovie/interface";

import { quaternionAt } from "../frame-reading/quaternionAt";
import { vectorAt } from "../frame-reading/vectorAt";
import type { IClipFrame } from "./IClipFrame";
import type { IClipKeys } from "./IClipKeys";
import { joinClipNumbers } from "./joinClipNumbers";

/**
 * Compare the source clock and its rounded absolute staging keys. The
 * difference of their linear time maps is largest at an endpoint.
 * The velocity controls of a Hermite segment are v, 3 delta/h - v - w,
 * w. Their hull bounds motion even when both endpoint velocities vanish.
 */
export function checkClipClock(
  frames: readonly IClipFrame[], { kept, poses, rates }: IClipKeys,
  offset: number, pace: number, tolerance: IAutoMovieTolerance,
  channels: readonly { coordinate: number; error: number }[],
) {
  const inserts = new Map<number, {
    offset: number; place: IAutoMovieVector3; velocity: IAutoMovieVector3;
    values: { coordinate: number; value: number; rate: number }[];
  }[]>();
  let source = 0;
  let clock = 0;
  let error = 0;
  let drift = 0;
  let unresolved = false;
  for (const [k, i] of kept.entries()) {
    const previous = source;
    const start = clock;
    const before = error;
    source = frames[i]!.time * pace;
    clock = offset + source;
    error = Math.abs((clock - offset) - source);
    drift = Math.max(drift, error);
    if (error > tolerance.time || (frames[i]!.jumps && error > 0)) unresolved = true;
    if (k === 0) continue;
    const j = kept[k - 1]!;
    if (frames[j]!.jumps) continue;
    const end = clock;
    const h = source - previous;
    if (end <= start || h <= 0) {
      unresolved = true;
      continue;
    }
    const miss = Math.max(error, before);
    if (!miss) continue;
    const a = poses[j]!.root;
    const b = poses[i]!.root;
    const l = rates[j]!;
    const r = rates[i]!;
    const arrival = r.incomingTravel ?? r.travel;
    const speed = Math.max(AutoMovieGeometryMath.norm(l.travel), AutoMovieGeometryMath.norm(arrival)) / pace;
    const middle = (axis: number) => 3 * (b[axis]! - a[axis]!) / h -
      (l.travel[axis]! + arrival[axis]!) / pace;
    const bound = Math.max(speed, AutoMovieGeometryMath.hypot(middle(0), middle(1), middle(2)));
    // A normalized quaternion's angular speed is bounded by twice
    // the raw derivative over its minimum norm. Project all controls
    // on the midpoint direction of the shorter hemisphere.
    const turn = AutoMovieGeometryQuaternion.angle(quaternionAt(a, 3), quaternionAt(b, 3));
    const omega = Math.max(AutoMovieGeometryMath.norm(l.turning), AutoMovieGeometryMath.norm(r.turning)) / pace;
    const lower = AutoMovieGeometryMath.cos(turn / 4) - h * omega / 6;
    const derivative = 6 * AutoMovieGeometryMath.sin(turn / 4) / h + omega;
    if (lower <= 0 || (2 * derivative * miss + Math.abs(end - start - h) * omega) >
        lower * AutoMovieGeometryMath.radians(tolerance.angle)) unresolved = true;
    // In addition to time displacement, the Hermite velocity weights
    // change by at most a quarter of the change of duration.
    const change = Math.abs(end - start - h);
    const guardsFor = [];
    for (const { coordinate, error: allowed } of channels) {
      const left = l.values[coordinate]! / pace;
      const right = r.values[coordinate]! / pace;
      const mid = 3 * (poses[i]!.values[coordinate]! - poses[j]!.values[coordinate]!) / h - left - right;
      const endpoint = Math.max(Math.abs(left), Math.abs(right));
      if (miss * Math.max(endpoint, Math.abs(mid)) + change * endpoint / 4 > allowed / 2)
        guardsFor.push({ coordinate, left, mid, right });
    }
    if (!guardsFor.length && miss * bound + change * speed / 4 <= tolerance.distance / 2) continue;
    // Restrict the source cubic to the first and last representable
    // interior instants. Between them the value and derivative at both
    // ends reproduce that cubic. No staging instant lies in either gap.
    const last = error === 0 ? end : AutoMovieGeometryMath.adjacentFloat64(end, false);
    const first = before === 0 ? start : AutoMovieGeometryMath.adjacentFloat64(start, true);
    const guards = [];
    for (const t of new Set([first, last])) {
      if (t <= start || t >= end) continue;
      const elapsed = t - offset - previous;
      if (elapsed <= 0 || elapsed >= h) {
        unresolved = true;
        continue;
      }
      const position = joinClipNumbers(a.subarray(0, 3), l.travel, b.subarray(0, 3), arrival,
        h / pace, elapsed / pace);
      const u = elapsed / h;
      const rate = (axis: number) => ((1 - u) * (1 - u) * l.travel[axis]! + u * u * arrival[axis]!) / pace +
        2 * u * (1 - u) * middle(axis);
      const values = guardsFor.map(({ coordinate, left, mid, right }) => ({
        coordinate,
        value: (1 - u) * (1 - u) * ((1 + 2 * u) * poses[j]!.values[coordinate]! + u * h * left) +
          u * u * ((3 - 2 * u) * poses[i]!.values[coordinate]! - (1 - u) * h * right),
        rate: (1 - u) * (1 - u) * left + 2 * u * (1 - u) * mid + u * u * right,
      }));
      guards.push({ offset: t, place: vectorAt(position, 0), velocity: { x: rate(0), y: rate(1), z: rate(2) }, values });
    }
    if (guards.length) inserts.set(i, guards);
  }
  return { drift, unresolved, inserts };
}
