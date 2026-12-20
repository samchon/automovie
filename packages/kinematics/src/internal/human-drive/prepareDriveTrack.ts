import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryOutwardIntervalOperations as Bounds,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieModelProducts as Model,
  IAutoMovieMotionTrajectory as Trajectory,
  IAutoMovieResult as Result,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { pchipSlopes } from "../movement/pchipSlopes";
import type { IDriveInput } from "./IDriveInput";
import type { IDriveSpan } from "./IDriveSpan";
import type { IDriveTrack } from "./IDriveTrack";

export function prepareDriveTrack(
  inputs: readonly IDriveInput[],
  axis: Model.IAxis,
): Result<IDriveTrack, Finding, null> {
  const spans: IDriveSpan[] = [];
  const errors: Finding[] = [];
  let exit: number = 0;
  let until: number = -Infinity;
  let min: number = 0;
  let max: number = 0;
  for (const { row, keys, path } of inputs) {
    const { start, end } = row.interval;
    const times: Map<string, number | null> = new Map();
    for (const { name, filmSecond } of row.instants)
      times.set(name, times.has(name) ? null : filmSecond);
    if (start < until) errors.push(...motionFailure("motion.drive", "conflict", row.action,
      "one writer per joint at a time", "Another drive still owns the articulation.", path).errors);
    until = Math.max(until, end);
    if (!keys.length) errors.push(...motionFailure("motion.drive", "parameter", row.action,
      "at least one travel key", "The drive has no keys.", [...path, "keys"]).errors);
    const points: Trajectory.ISample[] = [];
    for (const [i, { time, travel }] of keys.entries()) {
      const second: number | null | undefined = times.get(time);
      const key: (string | number)[] = [...path, "keys", i];
      if (second == null) errors.push(...motionFailure("motion.drive", "reference", time,
        "one named action instant", "The drive instant is missing or ambiguous.", [...key, "time"]).errors);
      else if (!(second >= start && (!points.length || second > points.at(-1)!.time)))
        errors.push(...motionFailure("motion.drive", "timing", time,
          "strictly increasing drive instants", "The key has no forward time span.", [...key, "time"]).errors);
      const x: number = travel === "rest" ? 0 : exit + travel;
      if (!(Math.abs(x) <= Number.MAX_VALUE && (!axis.range || (x >= axis.range[0] && x <= axis.range[1]))))
        errors.push(...motionFailure("motion.drive", "range", travel,
          "travel inside the model joint range", "The requested coordinate exceeds its travel.", [...key, "travel"]).errors);
      else if (!i && (travel === "rest" ? exit !== 0 : travel !== 0))
        errors.push(...motionFailure("motion.drive", "conflict", travel,
        "the entered coordinate at the first key", "The drive jumps from its entry state.", [...key, "travel"]).errors);
      if (second != null) points.push({ time: second, x, z: 0 });
    }
    if (errors.length || points.length < 2) continue;

    // SciPy e29dcb65 scipy/interpolate/_cubic.py:287-303 and tests/test_polyint.py:549-570.
    // Use the interior PCHIP rates. Both exterior holds have zero rate.
    const rates: number[] = pchipSlopes(points, "x");
    for (const [i, key] of keys.entries())
      if (i === 0 || i === keys.length - 1 || key.stop) rates[i] = 0;
    for (let i: number = 1; i < points.length; ++i) {
      const a: Trajectory.ISample = points[i - 1]!;
      const b: Trajectory.ISample = points[i]!;
      if (a.time >= end) break;
      const stop: number = Math.min(end, b.time);
      if (a.x === b.x) continue;
      const width: number = b.time - a.time;
      const left: number = rates[i - 1]!;
      const right: number = rates[i]!;
      const speed: number = maximumRate(a, b, left, right);
      if (!(speed <= Number.MAX_VALUE && Math.abs(width * left) <= Number.MAX_VALUE &&
          Math.abs(width * right) <= Number.MAX_VALUE))
        return motionFailure("motion.drive", "range", keys[i]!.time, "representable drive rates",
          "The span cannot represent its interpolation or rate bound.", [...path, "keys", i]);
      const curve: (u: number) => number = Math3.prepareCubicHermiteValue(a.x, left, b.x, right, width);
      const low: number = Math.min(a.x, b.x);
      const high: number = Math.max(a.x, b.x);
      // Keep the original duration across a cut and carry its actual exit.
      function at(second: number): number {
        if (second === a.time) return a.x;
        if (second === b.time) return b.x;
        return Math.min(high, Math.max(low, curve((second - a.time) / width)));
      }
      exit = at(stop);
      spans.push({ start: a.time, end: stop, exit, at, speed });
      min = Math.min(min, exit);
      max = Math.max(max, exit);
    }
  }
  if (errors.length) return { success: false, value: null, errors };
  return { success: true, value: {
    min, max,
    at(second) {
      const index: number = firstAfter(second);
      const span: IDriveSpan | undefined = spans[index];
      if (span && span.start <= second) return span.at(second);
      return index ? spans[index - 1]!.exit : 0;
    },
    speed({ start, end }) {
      let speed: number = 0;
      for (let i: number = firstAfter(start); i < spans.length && spans[i]!.start < end; ++i)
        speed = Math.max(speed, spans[i]!.speed);
      return speed;
    },
  } };

  function firstAfter(second: number): number {
    let low: number = 0;
    let high: number = spans.length;
    while (low < high) {
      const mid: number = Math.floor((low + high) / 2);
      if (spans[mid]!.end <= second) low = mid + 1;
      else high = mid;
    }
    return low;
  }

  // TinySpline bb3b02cd src/tinyspline.c:2053-2067 and test/c/derive.c:71-95.
  // The quadratic derivative lies in the hull of its three Bernstein controls.
  function maximumRate(a: Trajectory.ISample, b: Trajectory.ISample, left: number, right: number): number {
    const add = Bounds.addOutwardIntervals;
    const point = Bounds.pointOutwardInterval;
    try {
      const secant = Bounds.divideOutwardIntervals(add(point(b.x), point(-a.x)), add(point(b.time), point(-a.time)));
      const middle = add(Bounds.multiplyOutwardIntervals(point(3), secant), add(point(-left), point(-right)));
      return Math.max(Math.abs(left), Math.abs(right), Math.abs(middle[0]), Math.abs(middle[1]));
    } catch {
      return Infinity;
    }
  }
}
