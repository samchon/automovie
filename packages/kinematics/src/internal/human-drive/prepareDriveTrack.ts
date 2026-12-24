import {
  AutoMovieGeometryOutwardIntervalOperations as Bounds,
  AutoMovieGeometryInterpolationOperations as Interpolation,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryKeyframeSearch as Search,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieModelProducts as Model,
  IAutoMovieResult as Result,
  IAutoMovieMotionTrajectory as Trajectory,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { pchipSlopes } from "../movement/pchipSlopes";
import type { IDriveInput } from "./IDriveInput";
import type { IDriveSpan } from "./IDriveSpan";
import type { IDriveTrack } from "./IDriveTrack";

export function prepareDriveTrack(
  inputs: readonly IDriveInput[],
  axis: Model.IAxis,
  initial: number = 0,
): Result<IDriveTrack, Finding, null> {
  const spans: IDriveSpan[] = [];
  const errors: Finding[] = [];
  let exit: number = initial;
  let rowUntil: number = -Infinity;
  let sameRowUntil: number = -Infinity;
  let previousRow: IDriveInput["row"] | undefined;
  let min: number = initial;
  let max: number = initial;
  for (const { row, keys, path, minimumJerk } of inputs) {
    const { start, end } = row.interval;
    const times: Map<string, number | null> = new Map();
    for (const { name, filmSecond } of row.instants)
      times.set(name, times.has(name) ? null : filmSecond);
    const firstKeyTime: number | null | undefined = keys.length
      ? times.get(keys[0]!.time)
      : undefined;
    const lastKeyTime: number | null | undefined = keys.length
      ? times.get(keys.at(-1)!.time)
      : undefined;
    const activeStart: number = typeof firstKeyTime === "number"
      ? firstKeyTime
      : start;
    const activeEnd: number = typeof lastKeyTime === "number"
      ? Math.min(end, lastKeyTime)
      : end;
    if (row === previousRow) {
      if (activeStart < sameRowUntil) errors.push(...motionFailure("motion.drive", "conflict", row.action,
        "one writer per joint at a time", "Another drive still owns the articulation.", path).errors);
      sameRowUntil = Math.max(sameRowUntil, activeEnd);
    } else {
      if (start < rowUntil) errors.push(...motionFailure("motion.drive", "conflict", row.action,
        "one writer per joint at a time", "Another drive still owns the articulation.", path).errors);
      previousRow = row;
      rowUntil = Math.max(rowUntil, end);
      sameRowUntil = activeEnd;
    }
    if (!keys.length) errors.push(...motionFailure("motion.drive", "parameter", row.action,
      "at least one travel key", "The drive has no keys.", [...path, "keys"]).errors);
    const points: Trajectory.ISample[] = [];
    for (const [i, { time, travel }] of keys.entries()) {
      const second: number | null | undefined = times.get(time);
      const key: (string | number)[] = [...path, "keys", i];
      if (typeof second !== "number") errors.push(...motionFailure("motion.drive", "reference", time,
        "one named action instant", "The drive instant is missing or ambiguous.", [...key, "time"]).errors);
      else if (
        !(second >= start &&
        (!points.length ||
        second > points.at(-1)!.time))
      )
        errors.push(...motionFailure("motion.drive", "timing", time,
          "strictly increasing drive instants", "The key has no forward time span.", [...key, "time"]).errors);
      if (travel === "forwardStop" && !axis.range) {
        errors.push(...motionFailure("motion.drive", "affordance", travel, "a finite upper stop",
          "The articulation has no forward limit.", [...path, "mechanism", "travel"]).errors);
        continue;
      }
      const x: number = travel === "rest"
        ? 0
        : travel === "forwardStop"
          ? axis.range![1]
          : exit + travel;
      if (
        !(Math.abs(x) <= Number.MAX_VALUE &&
        (!axis.range ||
        (x >= axis.range[0] &&
        x <= axis.range[1])))
      )
        errors.push(...motionFailure("motion.drive", "range", travel,
          "travel inside the model joint range", "The requested coordinate exceeds its travel.", [...key, "travel"]).errors);
      else if (!i && (typeof travel === "number" ? travel !== 0 : x !== exit))
        errors.push(...motionFailure("motion.drive", "conflict", travel,
          "the entered coordinate at the first key", "The drive jumps from its entry state.", [...key, "travel"]).errors);
      if (typeof second === "number") points.push({ time: second, x, z: 0 });
    }
    if (errors.length || points.length < 2) continue;

    // SciPy e29dcb65 scipy/interpolate/_cubic.py:287-303 and tests/test_polyint.py:549-570.
    // Use the interior PCHIP rates. Both exterior holds have zero rate.
    const jerk = minimumJerk ? Sampling.prepareMinimumJerk() : undefined;
    const rates: number[] = jerk ? [] : pchipSlopes(points, "x");
    if (!jerk) for (const [i, key] of keys.entries())
      if (i === 0 || i === keys.length - 1 || key.stop) rates[i] = 0;
    for (let i: number = 1; i < points.length; ++i) {
      const a: Trajectory.ISample = points[i - 1]!;
      const b: Trajectory.ISample = points[i]!;
      if (a.time >= end) break;
      const stop: number = Math.min(end, b.time);
      if (a.x === b.x) continue;
      const width: number = b.time - a.time;
      const left: number = jerk ? 0 : rates[i - 1]!;
      const right: number = jerk ? 0 : rates[i]!;
      const speed: number = maximumRate(a, b, left, right, jerk);
      if (!(speed <= Number.MAX_VALUE && Math.abs(width * left) <= Number.MAX_VALUE &&
          Math.abs(width * right) <= Number.MAX_VALUE))
        return motionFailure("motion.drive", "range", keys[i]!.time, "representable drive rates",
          "The span cannot represent its interpolation or rate bound.", [...path, "keys", i]);
      const curve: (u: number) => number = jerk
        ? (u) => a.x + (b.x - a.x) * jerk.share(u)
        : Math3.prepareCubicHermiteValue(a.x, left, b.x, right, width);
      const low: number = Math.min(a.x, b.x);
      const high: number = Math.max(a.x, b.x);
      // Keep the original duration across a cut and carry its actual exit.
      function at(second: number): number {
        if (second === a.time) return a.x;
        if (second === b.time) return b.x;
        return Math.min(high, Math.max(low, curve((second - a.time) / width)));
      }
      exit = at(stop);
      // SciPy e29dcb65 scipy/interpolate/_cubic.py:143-155 and
      // tests/test_polyint.py:893-899. Differentiate the same unclipped
      // Hermite segment in film seconds, including the incoming rate at a cut.
      const slope: number = (b.x - a.x) / width;
      function rate(second: number): number {
        if (second === a.time) return left;
        if (second === b.time) return right;
        if (jerk) return slope * jerk.rate((second - a.time) / width);
        const [, h10, h01, h11] = Interpolation.cubicHermiteBasis(
          (second - a.time) / width,
          1,
        );
        return h01 * slope + h10 * left + h11 * right;
      }
      spans.push({ start: a.time, end: stop, exit, at, rate, speed });
      min = Math.min(min, exit);
      max = Math.max(max, exit);
    }
  }
  if (errors.length) return { success: false, value: null, errors };
  const firstAfter: (second: number) => number = Search.prepareFirstAfter(
    spans.length,
    (i) => spans[i]!.end,
  );
  return { success: true, value: {
    min, max,
    at(second) {
      const index: number = firstAfter(second);
      const span: IDriveSpan | undefined = spans[index];
      if (span && span.start <= second) return span.at(second);
      return index ? spans[index - 1]!.exit : initial;
    },
    sample(second) {
      const index: number = firstAfter(second);
      const span: IDriveSpan | undefined = spans[index];
      const previous: IDriveSpan | undefined = spans[index - 1];
      const active: IDriveSpan | undefined = span && span.start <= second ? span : undefined;
      const value: number = active ? active.at(second) : (previous?.exit ?? initial);
      const right: number = active ? active.rate(second) : 0;
      const left: number = active && active.start < second ? right :
        previous?.end === second ? previous.rate(second) : 0;
      return { value, left, right };
    },
    speed({ start, end }) {
      let speed: number = 0;
      for (
        let i: number = firstAfter(start);
        i < spans.length && spans[i]!.start < end;
        ++i
      )
        speed = Math.max(speed, spans[i]!.speed);
      return speed;
    },
  } };

  // TinySpline bb3b02cd src/tinyspline.c:2053-2067 and test/c/derive.c:71-95.
  // The quadratic derivative lies in the hull of its three Bernstein controls.
  function maximumRate(a: Trajectory.ISample, b: Trajectory.ISample, left: number, right: number,
    jerk: Sampling.IMinimumJerk | undefined): number {
    const add = Bounds.addOutwardIntervals;
    const point = Bounds.pointOutwardInterval;
    try {
      const secant = Bounds.divideOutwardIntervals(
        add(point(b.x), point(-a.x)),
        add(point(b.time), point(-a.time)),
      );
      // Klampt 371bb984 Python/klampt/model/trajectory.py:2143-2145.
      // The normalized rate is proportional to u²(1-u)², maximal at 1/2.
      // Evaluate that rate directly, as the source's evmax doubles the peak.
      if (jerk) {
        const peak = Bounds.multiplyOutwardIntervals(
          point(jerk.rate(0.5)),
          secant,
        );
        return Math.max(Math.abs(peak[0]), Math.abs(peak[1]));
      }
      const middle = add(
        Bounds.multiplyOutwardIntervals(point(3), secant),
        add(point(-left), point(-right)),
      );
      return Math.max(
        Math.abs(left),
        Math.abs(right),
        Math.abs(middle[0]),
        Math.abs(middle[1]),
      );
    } catch {
      return Infinity;
    }
  }
}
