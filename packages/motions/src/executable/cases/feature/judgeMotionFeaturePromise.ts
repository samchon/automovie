import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMotionCaptureCase } from "../../internal/IMotionCaptureCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { judgeMotionFeatureCount } from "./judgeMotionFeatureCount";
import { judgeMotionFeatureHold } from "./judgeMotionFeatureHold";
import { judgeMotionFeatureScatter } from "./judgeMotionFeatureScatter";
import { listMotionFeatureTimes } from "./listMotionFeatureTimes";
import { prepareMotionFeaturePoint } from "./prepareMotionFeaturePoint";
import { readMotionFeatureInstant } from "./readMotionFeatureInstant";

/** Judge the case's own bounds on retained observations at its promised instants. */
export function judgeMotionFeaturePromise(
  motion: Motion,
  film: Reader,
  promise: Exclude<IMotionFeaturePromise, IMotionFeaturePromise.IRefuse>,
  cast?: readonly string[],
  measured?: (subject: string) => IAutoMovieBodyMeasure,
  shapes?: (prop: string) => readonly IAutoMoviePhysicalShape[],
): IMotionCaptureCase.IVerdict {
  const name = JSON.stringify(promise);
  function fail(detail: string): IMotionCaptureCase.IVerdict {
    return { name, passed: false, detail };
  }
  if (!cast) {
    const opening = film.read({ filmSecond: film.interval.start });
    if (!opening.success) return fail(JSON.stringify(opening.errors));
    cast = opening.value.performers.map((actor) => actor.id);
  }
  const first = cast[0];
  if (first === undefined) return fail("the film has no first performer");
  const subject = "subject" in promise ? promise.subject ?? first : first;
  if (!cast.includes(subject)) return fail(`nobody is named "${subject}"`);
  const instant = (at: IMotionFeatureCase.Instant) => readMotionFeatureInstant(film, at, first);
  function compare(
    a: Motion.ComparisonFrame, b: Motion.ComparisonFrame,
    measure: Motion.IFrameComparison["measure"], from?: number,
  ): (filmSecond: number) => number | string {
    return (filmSecond) => {
      const result = motion.audit.compareFrames(film, {
        first: a, second: b, measure, at: { filmSecond },
        ...(from === undefined ? {} : { firstAt: { filmSecond: from } }),
      });
      return result.success ? result.value.value : JSON.stringify(result.errors);
    };
  }
  /** The range in metres, of the body it counts. */
  function metres(range: IMotionFeaturePromise.IBodyRange): IMotionFeaturePromise.IRange | string {
    const { minimum, maximum, per } = range;
    if (per === undefined) return range;
    const owner = per.subject ?? first!;
    if (measured === undefined) return `no body of ${owner} to measure`;
    if (per.measures.length === 0) return "the promise names no length of the body";
    const body = measured(owner);
    const length = per.measures.reduce((sum, name) => sum + body[name], 0);
    return {
      ...(minimum === undefined ? {} : { minimum: minimum * length }),
      ...(maximum === undefined ? {} : { maximum: maximum * length }),
    };
  }
  /** Read where a point lies on the world's floor. */
  function readFloor(
    point: IMotionFeaturePoint, at: IMotionFeatureCase.Instant,
  ): { x: number; z: number } | string {
    const time = instant(at);
    if (typeof time === "string") return time;
    const frame = prepareMotionFeaturePoint(point, first!);
    const x = compare(plane({ x: 1, y: 0, z: 0 }), frame, "projection")(time);
    if (typeof x === "string") return x;
    const z = compare(plane({ x: 0, y: 0, z: 1 }), frame, "projection")(time);
    return typeof z === "string" ? z : { x, z };
  }
  if (promise.type === "order") {
    const times: number[] = [];
    for (const event of promise.instants) {
      const time = instant(event);
      if (typeof time === "string") return fail(time);
      times.push(time);
    }
    return {
      name,
      passed: times.length > 1 && times[0]! < times.at(-1)! &&
        times.every((time, i) => i === 0 || times[i - 1]! <= time),
      detail: `${times.map((time) => time.toFixed(3)).join(", ")} s`,
    };
  }
  if (promise.type === "last" || promise.type === "travel") {
    const from = instant(promise.from);
    const to = instant(promise.to);
    if (typeof from === "string") return fail(from);
    if (typeof to === "string") return fail(to);
    if (promise.type === "last") return judgeRange(name, "s", promise, [to], () => to - from);
    const range = metres(promise);
    if (typeof range === "string") return fail(range);
    const point = prepareMotionFeaturePoint(promise.point, first);
    if (promise.along !== undefined) {
      const place = compare(plane(promise.along), point, "projection");
      const gone = (filmSecond: number): number | string => {
        const reached = place(filmSecond);
        if (typeof reached === "string") return reached;
        const left = place(from);
        return typeof left === "string" ? left : reached - left;
      };
      if (promise.as === undefined) return judgeRange(name, "m", range, [to], gone);
      const way = compare(point, point, "distance", from);
      return judgeRange(name, "deg", promise, [to], (filmSecond) => {
        const along = gone(filmSecond);
        const whole = way(filmSecond);
        if (typeof along === "string") return along;
        if (typeof whole === "string") return whole;
        return whole === 0 ? "the point does not move" : (Math.acos(Math.max(-1, Math.min(1, along / whole))) * 180) / Math.PI;
      });
    }
    if (promise.as !== undefined) return fail("An angle needs the direction it is read from.");
    const measure = promise.measure === "height" ? "rise"
      : promise.measure === "floor" ? "horizontal" : "distance";
    return judgeRange(name, "m", range, [to], compare(point, point, measure, from));
  }
  if (promise.type === "turned") {
    const to = instant(promise.to);
    if (typeof to === "string") return fail(to);
    const place = readFloor(promise.of, promise.from);
    if (typeof place === "string") return fail(place);
    const pivot = readFloor(promise.about.point, promise.about.at);
    if (typeof pivot === "string") return fail(pivot);
    const reached = readFloor(promise.point, promise.to);
    if (typeof reached === "string") return fail(reached);
    const turn = (promise.degrees * Math.PI) / 180;
    const x = place.x - pivot.x;
    const z = place.z - pivot.z;
    const added = { x: 0, z: 0 };
    for (const axis of ["x", "z"] as const)
      for (const [length, share] of Object.entries(promise.offset?.[axis] ?? {})) {
        if (measured === undefined) return fail(`no body of ${first} to measure`);
        added[axis] += share * measured(first)[length as keyof IAutoMovieBodyMeasure];
      }
    const due = {
      x: pivot.x + x * Math.cos(turn) + z * Math.sin(turn) + added.x,
      z: pivot.z - x * Math.sin(turn) + z * Math.cos(turn) + added.z,
    };
    return judgeRange(name, "m", { maximum: promise.within ?? Tolerance.FILM_SITE }, [to],
      () => Math.hypot(reached.x - due.x, reached.z - due.z));
  }
  if (promise.type === "end") {
    let last: Reader.IAction | undefined;
    for (let i = film.actions.length - 1; i >= 0; i--) {
      const action = film.actions[i]!;
      if (action.performer === subject && action.overlay === null) {
        last = action;
        break;
      }
    }
    if (!last) return fail("no action");
    const base = last.exitBase;
    if (base === null) return fail("missing support state");
    return { name, passed: base === promise.base, detail: base };
  }
  /** Read a signed place along a direction of the world. */
  function readPlace(point: IMotionFeaturePoint, along: IAutoMovieVector3): (filmSecond: number) => number | string {
    return compare(plane(along), prepareMotionFeaturePoint(point, first!), "projection");
  }
  if (promise.type === "touches" || promise.type === "circles" || promise.type === "lands" || promise.type === "extreme" || promise.type === "fastest" || promise.type === "swings" || promise.type === "scatter") {
    const read = {
      instant: (at: IMotionFeatureCase.Instant): number => required(instant(at)),
      place: (point: IMotionFeaturePoint, along: IAutoMovieVector3) => {
        const place = readPlace(point, along);
        return (filmSecond: number): number => required(place(filmSecond));
      },
    };
    try {
      if (promise.type === "scatter")
        return judgeMotionFeatureScatter(promise, { ...read, dispersion: (request) => motion.audit.dispersion(request) });
      return judgeMotionFeatureCount(name, promise, {
        ...read,
        interval: film.interval,
        gap: (a, b, on) => {
          const [from, to] = [prepareMotionFeaturePoint(a, first), prepareMotionFeaturePoint(b, first)];
          const read = on === "surface" ? compare(to, from, "projection") : compare(from, to, "distance");
          return (filmSecond) => Math.abs(required(read(filmSecond)));
        },
      });
    } catch (error) {
      if (error instanceof Unread) return fail(error.message);
      throw error;
    }
  }
  if (promise.type === "widest" || promise.type === "stays" || promise.type === "wraps" || promise.type === "clears")
    return judgeMotionFeatureHold(name, promise, { motion, film, first, subject, instant, ...(shapes === undefined ? {} : { shapes }) });
  if (promise.type === "launch") {
    const from = instant(promise.from);
    if (typeof from === "string") return fail(from);
    const to = instant(promise.to);
    if (typeof to === "string") return fail(to);
    const releases = film.interactions.filter((row) => row.kind === "release" &&
      row.actor === subject && row.object === promise.prop && row.filmSecond === from);
    if (releases.length !== 1) return fail(`${subject} lets go of ${promise.prop} ${releases.length} times at ${from.toFixed(3)} s`);
    const target: number[] = [];
    for (const axis of [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }]) {
      const place = readPlace(promise.target, axis)(to);
      if (typeof place === "string") return fail(place);
      target.push(place);
    }
    const sent = motion.audit.release(film, {
      interaction: releases[0]!.id,
      incoming: { step: 1 / 480, until: to, target: { x: target[0]!, y: target[1]!, z: target[2]! } },
    });
    if (!sent.success) return fail(JSON.stringify(sent.errors));
    const { speed, incoming } = sent.value;
    if (incoming === undefined) return fail("the hand's motion before the release was not read");
    return {
      name,
      passed: incoming.miss <= promise.within && Math.abs(incoming.speed - speed) <= 0.1 * speed,
      detail: `${incoming.speed.toFixed(2)} m/s in the hand, ${speed.toFixed(2)} m/s after it, ${(1000 * incoming.miss).toFixed(1)} mm off`,
    };
  }
  if (promise.type === "meet" && promise.once) {
    if (promise.during.type !== "between" || promise.on !== undefined || promise.flat)
      return fail("Two points meet once in an interval, over their whole distance.");
    const from = instant(promise.during.from);
    if (typeof from === "string") return fail(from);
    const to = instant(promise.during.to);
    if (typeof to === "string") return fail(to);
    // A thing thrown at 20 m/s goes 8 mm between two readings, so its nearest one lies within 4 mm of the true pass.
    const nearest = motion.audit.compareFrames(film, {
      first: prepareMotionFeaturePoint(promise.a, first), second: prepareMotionFeaturePoint(promise.b, first),
      measure: "distance", extremum: "minimum",
      at: { interval: { start: from, end: to }, rate: { numerator: 2400, denominator: 1 } },
    });
    if (!nearest.success) return fail(JSON.stringify(nearest.errors));
    const { value, filmSecond } = nearest.value;
    return {
      name, passed: value <= (promise.within ?? Tolerance.FILM_SITE),
      detail: `${(1000 * value).toFixed(1)} mm at ${filmSecond.toFixed(3)} s`,
    };
  }
  const times = listMotionFeatureTimes(film, promise.during, first);
  if (typeof times === "string") return fail(times);
  switch (promise.type) {
    case "meet":
    case "apart": {
      const a = prepareMotionFeaturePoint(promise.a, first);
      const b = prepareMotionFeaturePoint(promise.b, first);
      const off = compare(b, a, "projection");
      const gap = promise.on === "surface"
        ? (filmSecond: number) => {
          const height = off(filmSecond);
          return typeof height === "string" ? height : Math.abs(height);
        }
        : compare(a, b, promise.on === "floor" ? "horizontal" : "distance");
      if (promise.type === "apart") {
        const range = metres(promise);
        return typeof range === "string" ? fail(range) : judgeRange(name, "m", range, times, gap);
      }
      if (promise.flat && [a, b].some((frame) =>
        frame.type === "joint" || frame.type === "root" || frame.type === "centerOfMass" ||
        (frame.type === "point" && frame.normal === undefined)))
        return fail("A flat contact requires two surface normals.");
      const near = judgeRange(name, "m", { maximum: promise.within ?? Tolerance.FILM_SITE }, times, gap);
      return !near.passed || !promise.flat ? near
        : judgeRange(name, "deg", { maximum: Tolerance.FILM_SITE_ATTITUDE }, times, compare(a, b, "opposition"));
    }
    case "past": {
      const range = promise.as === "share" ? promise : metres(promise);
      if (typeof range === "string") return fail(range);
      const point = compare(plane(promise.along), prepareMotionFeaturePoint(promise.point, first), "projection");
      const of = compare(plane(promise.along), prepareMotionFeaturePoint(promise.of, first), "projection");
      const length = compare(
        prepareMotionFeaturePoint(promise.of, first), prepareMotionFeaturePoint(promise.point, first), "distance",
      );
      return judgeRange(name, promise.as === "share" ? "of the distance" : "m", range, times, (filmSecond) => {
        const reached = point(filmSecond);
        if (typeof reached === "string") return reached;
        const passed = of(filmSecond);
        if (typeof passed === "string") return passed;
        if (promise.as !== "share") return reached - passed;
        const whole = length(filmSecond);
        if (typeof whole === "string") return whole;
        return whole === 0 ? "the two points are one place" : (reached - passed) / whole;
      });
    }
    case "faces":
      if (promise.point.type === "joint" || promise.point.type === "root" || promise.point.type === "mass")
        return fail("A joint, a root and a centre of mass face nothing.");
      return judgeRange(name, "deg", promise, times, compare(
        prepareMotionFeaturePoint(promise.point, first), plane(promise.toward), "tilt",
      ));
    case "aim":
      return judgeRange(name, "deg", promise, times, compare(
        { type: "joint", performer: subject, path: [promise.bone] },
        prepareMotionFeaturePoint(promise.at, first), "aim",
      ));
    case "height":
      return judgeRange(name, "m", promise, times, (filmSecond) => {
        const result = motion.audit.boneExtent(film, {
          subject, bones: promise.bones, at: { filmSecond }, along: { x: 0, y: 1, z: 0 },
        });
        return result.success ? result.value.min : JSON.stringify(result.errors);
      }, true);
    case "bend": {
      const angle = (filmSecond: number): number | string => {
        const result = film.read({ filmSecond });
        if (!result.success) return JSON.stringify(result.errors);
        const actor = result.value.performers.find((row) => row.id === subject);
        if (!actor?.motion) return `no pose of ${subject} at ${filmSecond.toFixed(3)} s`;
        // A pose may leave out the joints that are neutral.
        return actor.motion.pose.joints.find((row) => row.bone === promise.bone)?.[promise.axis] ?? 0;
      };
      if (promise.since === undefined) return judgeRange(name, "deg", promise, times, angle);
      const since = instant(promise.since);
      if (typeof since === "string") return fail(since);
      const base = angle(since);
      if (typeof base === "string") return fail(base);
      return judgeRange(name, "deg", promise, times, (time) => {
        const current = angle(time);
        return typeof current === "string" ? current : current - base;
      });
    }
    case "show":
      return judgeRange(name, "weight", promise, times, (filmSecond) => {
        const result = film.read({ filmSecond });
        if (!result.success) return JSON.stringify(result.errors);
        const actor = result.value.performers.find((row) => row.id === subject);
        const face = actor?.motion?.expression?.blendshapes;
        const shown = face?.find((row) => row.channel === promise.channel);
        if (shown) return shown.weight;
        return promise.untouched ? 0
          : `no action of ${subject} names ${promise.channel} at ${filmSecond.toFixed(3)} s`;
      });
    case "custody": {
      for (const time of times) {
        const active = film.custody.filter(({ prop, interval }) =>
          prop === promise.prop && interval.start <= time && time <= interval.end);
        if (!active.length || active.some(({ carrier }) => carrier !== subject))
          return fail(`${subject} lacks exclusive custody of ${promise.prop} at ${time.toFixed(3)} s`);
      }
      return { name, passed: true, detail: `${subject} carries ${promise.prop}` };
    }
    case "bears": {
      const windows = film.contacts.filter((row) =>
        row.performer === subject && promise.parts.includes(row.part) &&
        (promise.on === undefined || promise.on.includes(row.support.kind === "ground" ? "ground" : row.support.subject)));
      let fewest = { count: Infinity, time: 0 };
      for (const time of times) {
        const count = new Set(windows.filter(({ start, end }) => start <= time && time <= end).map(({ part }) => part)).size;
        if (count < fewest.count) fewest = { count, time };
      }
      return { name, passed: fewest.count >= promise.least, detail: `${fewest.count} at ${fewest.time.toFixed(3)} s` };
    }
    case "contact": {
      const windows = film.contacts.filter((row) =>
        row.performer === subject && row.part === promise.part &&
        (promise.kind === undefined || row.kind === promise.kind) &&
        (promise.with === undefined ||
          (row.support.kind !== "ground" && row.support.subject === promise.with)));
      const wrong = times.find((time) =>
        windows.some(({ start, end }) => start <= time && time <= end) !== promise.open);
      return wrong === undefined ? { name, passed: true, detail: `at ${times.length} readings` }
        : fail(`${promise.open ? "absent" : "open"} at ${wrong.toFixed(3)} s`);
    }
  }
}

/** A reading the film does not hold, with the reason it gave. */
class Unread extends Error {}

function required(value: number | string): number {
  if (typeof value === "string") throw new Unread(value);
  return value;
}

/** The plane through the world's origin from which a signed place along a direction is read. */
function plane(normal: IAutoMovieVector3): Motion.ComparisonFrame {
  return { type: "point", point: { x: 0, y: 0, z: 0 }, normal };
}

/** Judge every reading against its range and show the one farthest out of it. */
function judgeRange(
  name: string,
  unit: "deg" | "m" | "s" | "weight" | "of the distance",
  range: IMotionFeaturePromise.IRange,
  times: readonly number[] | string,
  read: (t: number) => number | string,
  above: boolean = false,
): IMotionCaptureCase.IVerdict {
  if (typeof times === "string") return { name, passed: false, detail: times };
  const { minimum, maximum }: IMotionFeaturePromise.IRange = range;
  if (minimum === undefined && maximum === undefined)
    return { name, passed: false, detail: "the promise states no bound" };
  let passed: boolean = true;
  let worst: { value: number; time: number; past: number } | undefined;
  for (const time of times) {
    const value: number | string = read(time);
    if (typeof value === "string") return { name, passed: false, detail: value };
    const past: number = Math.max(
      minimum === undefined ? -Infinity : minimum - value,
      maximum === undefined ? -Infinity : value - maximum,
    );
    const inMinimum: boolean = minimum === undefined || (above ? value > minimum : value >= minimum);
    const inMaximum: boolean = maximum === undefined || value <= maximum;
    if (!(inMinimum && inMaximum))
      passed = false;
    if (worst === undefined || past > worst.past)
      worst = { value, time, past };
  }
  return {
    name,
    passed,
    detail: `${worst!.value.toFixed(4)} ${unit} at ${worst!.time.toFixed(3)} s (${
      minimum === undefined ? "" : `${above ? "above" : "at least"} ${minimum}`
    }${minimum !== undefined && maximum !== undefined ? ", " : ""}${
      maximum === undefined ? "" : `at most ${maximum}`
    } ${unit})`,
  };
}
