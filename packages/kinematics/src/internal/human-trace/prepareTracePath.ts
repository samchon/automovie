import {
  AutoMovieGeometryKeyframeSearch as Search,
  AutoMovieGeometryMotionSampling as Sampling,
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
import type { ITraceCircle } from "./ITraceCircle";
import type { ITracePath } from "./ITracePath";

const { share: minimumJerk } = Sampling.prepareMinimumJerk();

/**
 * Put a declared path on the film clock.
 *
 * A tool keeps one speed along a line or a circle. A hand moves from rest to
 * rest, so it eases between corners and over a whole circle, and a rebound eases
 * from beat to beat (Flash and Hogan, "The coordination of arm movements",
 * Journal of Neuroscience 5(7), 1985, 1688-1703). A hand whose path has no clock
 * of its own follows it while it touches. What comes before is its way there.
 *
 * @param circle Measures a circle at the film second at which it begins.
 */
export function prepareTracePath(
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "traceAlong" }>["props"],
  circle: (second: number) => Result<ITraceCircle, Finding, null>,
): Result<ITracePath, Finding, null> {
  const { action } = row;
  const { path, times, ratios } = props;
  const clock = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
  const opening: number | undefined = clock.get(props.start);
  const closing: number | undefined = clock.get(props.end);
  if (opening === undefined || closing === undefined || opening < row.entry || closing <= opening || closing === Infinity)
    return motionFailure("motion.trace", "timing", action, "a positive placed trace interval",
      "The trace has no ordered opening and closing instants.", [action, "start", "end"]);
  let touch: ITracePath["touch"];
  if (props.touch) {
    const from: number | undefined = clock.get(props.touch[0]);
    const to: number | undefined = clock.get(props.touch[1]);
    if (from === undefined || to === undefined || from < opening || to < from || closing < to)
      return motionFailure("motion.trace", "timing", action, "ordered contact instants inside the trace",
        "The surface contact lies outside its stroke or has no placed instant.", [action, "touch"]);
    touch = [from, to];
  } else if (props.contact) touch = [opening, closing];
  if (times && ratios)
    return motionFailure("motion.trace", "conflict", action, "one vertex clock",
      "Named instants and window shares cannot both place the vertices.", [action, "times", "ratios"]);
  const hand: boolean = props.effector.type === "hand";
  const [start, end]: readonly [number, number] = hand && !times && !ratios && touch && touch[0] < touch[1]
    ? touch : [opening, closing];

  if (path.type === "circle") {
    const { turns = 1 } = path;
    if (path.opening || times || ratios || typeof turns !== "number")
      return motionFailure("motion.trace", "service", path.type, "whole turns at one pace, without an opening above them",
        "A shaft through an opening and a default count of turns are read by the stages of a reach.", [action, "path"]);
    // A negative count runs the same circle the other way, as a mirrored action does.
    if (!Number.isSafeInteger(turns) || turns === 0)
      return motionFailure("motion.trace", "range", turns, "at least one whole turn either way", "The circle is not closed.",
        [action, "path", "turns"]);
    const measured = circle(start);
    if (!measured.success) return measured;
    const { radius, angle } = measured.value;
    const round = (a: number): Vector => ({ x: radius * Math.cos(a), y: 0, z: radius * Math.sin(a) });
    return { success: true, value: {
      start, end, touch, corners: [],
      marks: [{ time: start, point: round(angle) }, { time: start, point: round(angle + Math.PI) }],
      at(second) {
        const u: number = Math.max(0, Math.min(1, (second - start) / (end - start)));
        // Whole turns are taken off before the angle is evaluated, so that the end is the beginning.
        return round(angle + 2 * Math.PI * (((hand ? minimumJerk(u) : u) * turns) % 1));
      },
    } };
  }

  const points: readonly Vector[] = path.type === "polyline" ? path.points
    : [path.from, ...path.points].map((point) => V.scale(point, path.size));
  const rise: number = path.type === "rebound" ? path.rise * path.size : 0;
  if (path.type === "rebound" && (path.size <= 0 || path.rise < 0 || rise === Infinity))
    return motionFailure("motion.trace", "range", path.size, "a positive size and a rise that is not negative",
      "The rebound has no extent.", [action, "path"]);
  const eased: boolean = hand || path.type === "rebound";
  const count: number = points.length;
  if (count < 2)
    return motionFailure("motion.trace", "parameter", count, "at least two vertices",
      "A trace needs a span.", [action, "path", "points"]);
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
      const distance: number = V.distance(before, point);
      // Coordinates whose difference overflows have no segment between them.
      if (distance === Infinity)
        return motionFailure("motion.trace", "range", i, "a representable segment in metres",
          "The vertex separation exceeds the coordinate range.", [action, "path", "points", i]);
      if (paced) length += distance;
      segments.push(V.prepareLerp(before, point));
    }
    const key: number | undefined = times ? clock.get(times[i]!) : ratios ? ratios[i] : length;
    if (key === undefined || key === Infinity || (i === 0 ? key !== (times ? start : 0) : key <= keys[i - 1]!))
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
      if (i < count - 1) keys[i] = start + (end - start) * (paced ? keys[i]! / length : keys[i]!);
      if (keys[i]! <= keys[i - 1]!)
        return motionFailure("motion.trace", "timing", i, "distinct placed vertex times",
          "The placed clock cannot separate these vertices.", [action, field, i]);
    }
  }

  // Drake a09e1934 common/trajectories/piecewise_polynomial.cc:790-810,
  // test/piecewise_polynomial_test.cc:458-462 and test/piecewise_trajectory_test.cc:53-80.
  const segment = Search.prepareSegment(count, (i: number): number => keys[i]!, "next");
  function at(second: number): Vector {
    if (second <= start) return points[0]!;
    if (second >= end) return points[count - 1]!;
    const i: number = segment(second);
    const a: number = keys[i]!;
    const b: number = keys[i + 1]!;
    if (second === a) return points[i]!;
    if (second === b) return points[i + 1]!;
    const u: number = (second - a) / (b - a);
    const point: Vector = segments[i]!(eased ? minimumJerk(u) : u);
    // The first span of a rebound falls onto its first beat. Between beats it rises to the middle.
    return rise > 0 && i > 0 ? { ...point, y: point.y + rise * minimumJerk(2 * Math.min(u, 1 - u)) } : point;
  }
  // The height is monotone between vertices but for a rise. These extrema cover
  // the full closed contact interval, even when it cuts through two segments.
  if (touch) {
    const [from, to] = touch;
    if (at(from).y !== 0 || at(to).y !== 0 ||
        points.some((point, i) => from < keys[i]! && keys[i]! < to && point.y !== 0) ||
        (rise > 0 && keys.some((key, i) => i > 0 && i < count - 1 && from < keys[i + 1]! && key < to)))
      return motionFailure("motion.trace", "contact", action, "a trace on the frame's XZ plane during touch",
        "The material point leaves the declared surface.", [action, "touch"]);
  }
  return { success: true, value: { start, end, touch, at, corners: keys.slice(1, -1),
    marks: points.map((point, i) => ({ time: keys[i]!, point })) } };
}
