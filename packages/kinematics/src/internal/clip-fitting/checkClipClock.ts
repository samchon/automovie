import { AutoMovieGeometryMath as M, AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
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
) {
  const inserts = new Map<number, { offset: number; place: IAutoMovieVector3; velocity: IAutoMovieVector3 }[]>();
  const second = (i: number) => frames[i]!.time * pace;
  const clock = (i: number) => offset + second(i);
  const driftAt = (i: number) => Math.abs((clock(i) - offset) - second(i));
  let drift = 0;
  let unresolved = false;
  for (const [k, i] of kept.entries()) {
    const error = driftAt(i);
    drift = Math.max(drift, error);
    if (error > tolerance.time || (frames[i]!.jumps && error > 0)) unresolved = true;
    if (k === 0) continue;
    const j = kept[k - 1]!;
    if (frames[j]!.jumps) continue;
    const start = clock(j);
    const end = clock(i);
    const h = second(i) - second(j);
    if (end <= start || h <= 0) {
      unresolved = true;
      continue;
    }
    const miss = Math.max(error, driftAt(j));
    if (!miss) continue;
    const a = poses[j]!.root;
    const b = poses[i]!.root;
    const l = rates[j]!;
    const r = rates[i]!;
    const speed = Math.max(M.norm(l.travel), M.norm(r.travel)) / pace;
    const middle = (axis: number) => 3 * (b[axis]! - a[axis]!) / h -
      (l.travel[axis]! + r.travel[axis]!) / pace;
    const bound = Math.max(speed, M.hypot(middle(0), middle(1), middle(2)));
    // A normalized quaternion's angular speed is bounded by twice
    // the raw derivative over its minimum norm. Project all controls
    // on the midpoint direction of the shorter hemisphere.
    const turn = Q.angle(quaternionAt(a, 3), quaternionAt(b, 3));
    const omega = Math.max(M.norm(l.turning), M.norm(r.turning)) / pace;
    const lower = M.cos(turn / 4) - h * omega / 6;
    const derivative = 6 * M.sin(turn / 4) / h + omega;
    if (lower <= 0 || (2 * derivative * miss + Math.abs(end - start - h) * omega) >
        lower * M.radians(tolerance.angle)) unresolved = true;
    // In addition to time displacement, the Hermite velocity weights
    // change by at most a quarter of the change of duration.
    if (miss * bound + Math.abs(end - start - h) * speed / 4 <= tolerance.distance / 2) continue;
    // Restrict the source cubic to the first and last representable
    // interior instants. Between them the value and derivative at both
    // ends reproduce that cubic. No staging instant lies in either gap.
    const last = error === 0 ? end : M.adjacentFloat64(end, false);
    const first = driftAt(j) === 0 ? start : M.adjacentFloat64(start, true);
    const guards = [];
    for (const t of new Set([first, last])) {
      if (t <= start || t >= end) continue;
      const elapsed = t - offset - second(j);
      if (elapsed <= 0 || elapsed >= h) {
        unresolved = true;
        continue;
      }
      const position = joinClipNumbers(a.subarray(0, 3), l.travel, b.subarray(0, 3), r.travel,
        h / pace, elapsed / pace);
      const u = elapsed / h;
      const rate = (axis: number) => ((1 - u) * (1 - u) * l.travel[axis]! + u * u * r.travel[axis]!) / pace +
        2 * u * (1 - u) * middle(axis);
      guards.push({ offset: t, place: vectorAt(position, 0), velocity: { x: rate(0), y: rate(1), z: rate(2) } });
    }
    if (guards.length) inserts.set(i, guards);
  }
  return { drift, unresolved, inserts };
}
