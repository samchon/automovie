import {
  AutoMovieGeometryKeyframeSearch as Search,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { ITracePath } from "./ITracePath";

export function prepareTracePath(
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "traceAlong" }>["props"],
): Result<ITracePath, Finding, null> {
  const { action } = row;
  const { path, times, ratios } = props;
  const clock = new Map(
    row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
  );
  const start: number | undefined = clock.get(props.start);
  const end: number | undefined = clock.get(props.end);
  if (
    start === undefined ||
    end === undefined ||
    !(start >= row.entry &&
    end > start &&
    end < Infinity)
  )
    return motionFailure("motion.trace", "timing", action, "a positive placed trace interval",
      "The trace has no ordered opening and closing instants.", [action, "start", "end"]);
  let touch: ITracePath["touch"];
  if (props.touch) {
    const from: number | undefined = clock.get(props.touch[0]);
    const to: number | undefined = clock.get(props.touch[1]);
    if (
      from === undefined ||
      to === undefined ||
      !(start <= from &&
      from <= to &&
      to <= end)
    )
      return motionFailure("motion.trace", "timing", action, "ordered contact instants inside the trace",
        "The surface contact lies outside its stroke or has no placed instant.", [action, "touch"]);
    touch = [from, to];
  } else if (props.contact) touch = [start, end];

  if (path.type !== "polyline")
    return motionFailure("motion.trace", "service", path.type, "a held polyline",
      "The requested path requires another trajectory law.", [action, "path"]);
  const { points } = path;
  const count: number = points.length;
  if (count < 2)
    return motionFailure("motion.trace", "parameter", count, "at least two vertices",
      "A trace needs a span.", [action, "path", "points"]);
  if (times && ratios)
    return motionFailure("motion.trace", "conflict", action, "one vertex clock",
      "Named instants and window shares cannot both place the vertices.", [action, "times", "ratios"]);
  const field: string = times ? "times" : ratios ? "ratios" : "path";
  const supplied: number | undefined = (times ?? ratios)?.length;
  if (supplied !== undefined && supplied !== count)
    return motionFailure("motion.trace", "timing", supplied, "one time per vertex",
      "The clock and path differ in length.", [action, field]);

  // three.js 7817146 src/extras/core/CurvePath.js:89-118,156-184.
  // Without authored times, cumulative metres determine each vertex's share.
  const keys: number[] = [];
  const segments: ((ratio: number) => Vector)[] = [];
  const paced: boolean = !times && !ratios;
  let length: number = 0;
  for (const [i, point] of points.entries()) {
    if (i) {
      const before: Vector = points[i - 1]!;
      const delta: Vector = V.subtract(point, before);
      const distance: number = Math.hypot(delta.x, delta.y, delta.z);
      if (!(distance < Infinity))
        return motionFailure("motion.trace", "range", i, "a representable segment in metres",
          "The vertex separation exceeds the coordinate range.", [action, "path", "points", i]);
      if (paced) length += distance;
      segments.push(V.prepareLerp(before, point));
    }
    const key: number | undefined = times
      ? clock.get(times[i]!)
      : ratios
        ? ratios[i]
        : length;
    if (
      key === undefined ||
      !(key < Infinity &&
      (i === 0 ? key === (times ? start : 0) : key > keys[i - 1]!))
    )
      return motionFailure("motion.trace", "timing", i, "a strictly increasing vertex clock",
        "The vertex is unplaced or has no travel time.", [action, field, i]);
    keys.push(key);
  }
  if (!paced && keys[count - 1] !== (times ? end : 1))
    return motionFailure("motion.trace", "timing", action, "the last vertex at trace end",
      "The vertex clock does not cover the trace.", [action, field, count - 1]);
  if (!times) {
    keys[0] = start;
    keys[count - 1] = end;
    for (let i: number = 1; i < count; ++i) {
      if (i < count - 1)
        keys[i] = start + (end -
        start) * (paced ? keys[i]! / length : keys[i]!);
      if (!(keys[i]! > keys[i - 1]!))
        return motionFailure("motion.trace", "timing", i, "distinct placed vertex times",
          "The placed clock cannot separate these vertices.", [action, field, i]);
    }
  }

  // Drake a09e1934 common/trajectories/piecewise_polynomial.cc:790-810,
  // test/piecewise_polynomial_test.cc:458-462 and test/piecewise_trajectory_test.cc:53-80.
  const segment = Search.prepareSegment(
    count,
    (i: number): number => keys[i]!,
    "next",
  );
  function at(second: number): Vector {
    const i: number = segment(second);
    const a: number = keys[i]!;
    const b: number = keys[i + 1]!;
    if (second === a) return points[i]!;
    if (second === b) return points[i + 1]!;
    return segments[i]!((second - a) / (b - a));
  }
  // Local height is affine between breaks. These extrema cover the full
  // closed contact interval, even when it cuts through two segments.
  if (touch) {
    const [from, to] = touch;
    if (at(from).y !== 0 || at(to).y !== 0 ||
        points.some((point, i) => from < keys[i]! && keys[i]! < to && point.y !== 0))
      return motionFailure("motion.trace", "contact", action, "a trace on the frame's XZ plane during touch",
        "The material point leaves the declared surface.", [action, "touch"]);
  }
  return { success: true, value: { start, end, touch, at } };
}
