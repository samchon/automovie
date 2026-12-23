import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";
import type { IAutoMovieMotionInterval, IAutoMovieVector3 } from "@automovie/interface";

import type { IMotionCaptureCase } from "../../internal/IMotionCaptureCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/** Count and time what a displayed point does, never the events that announce it. */
export function judgeMotionFeatureCount(
  name: string,
  promise: judgeMotionFeatureCount.Promise,
  film: judgeMotionFeatureCount.IFilm,
): IMotionCaptureCase.IVerdict {
  switch (promise.type) {
    case "touches": {
      const gap = film.gap(promise.a, promise.b, promise.on);
      const within = promise.within ?? Tolerance.FILM_SITE;
      const touches: number[] = [];
      let away = false;
      for (const time of grid(film.instant(promise.during.from), film.instant(promise.during.to))) {
        const value = gap(time);
        if (value > 2 * within) away = true;
        else if (away && value <= within) {
          touches.push(time);
          away = false;
        }
      }
      return { name, passed: touches.length === promise.count, detail: listed(touches, "touches") };
    }
    case "circles": {
      const [u, v] = across(promise.along);
      const read = [u, v].map((axis) => {
        const point = film.place(promise.point, axis);
        const about = promise.about === undefined ? () => 0 : film.place(promise.about, axis);
        return (time: number) => point(time) - about(time);
      }) as [(time: number) => number, (time: number) => number];
      const path = grid(film.instant(promise.during.from), film.instant(promise.during.to))
        .map((time) => ({ x: read[0](time), y: read[1](time) }));
      const middle = {
        x: (Math.min(...path.map(({ x }) => x)) + Math.max(...path.map(({ x }) => x))) / 2,
        y: (Math.min(...path.map(({ y }) => y)) + Math.max(...path.map(({ y }) => y))) / 2,
      };
      let turned = 0;
      let last: number | undefined;
      for (const { x, y } of path) {
        // Next to the middle the line has no direction of its own.
        if (Math.hypot(x - middle.x, y - middle.y) <= Tolerance.FILM_REFINEMENT) continue;
        const angle = Math.atan2(y - middle.y, x - middle.x);
        if (last !== undefined) {
          const step = angle - last;
          const least = step - 2 * Math.PI * Math.round(step / (2 * Math.PI));
          // A point that comes out on the far side went through the middle, not round it.
          if (Math.abs(least) < THROUGH) turned += least;
        }
        last = angle;
      }
      const turns = Math.abs(turned) / (2 * Math.PI);
      return { name, passed: Math.round(turns) === promise.count, detail: `${turns.toFixed(2)} turns` };
    }
    case "swings": {
      const place = film.place(promise.point, promise.along);
      const least = promise.least ?? Tolerance.FILM_SITE;
      const swings: number[] = [];
      let out = false;
      let far = -Infinity;
      let near = Infinity;
      let turn = 0;
      for (const time of grid(film.instant(promise.during.from), film.instant(promise.during.to))) {
        const value = place(time);
        if (out) {
          if (value > far) [far, turn] = [value, time];
          else if (far - value > least) {
            swings.push(turn);
            [out, near] = [false, value];
          }
        } else {
          near = Math.min(near, value);
          if (value - near > least) [out, far, turn] = [true, value, time];
        }
      }
      return { name, passed: swings.length === promise.count, detail: listed(swings, "swings") };
    }
    case "extreme": {
      const place = film.place(promise.point, promise.along);
      const within = promise.within ?? FRAME;
      const missed: number[] = [];
      for (const at of promise.instants) {
        const time = film.instant(at);
        const near = grid(time - within, time + within);
        const signs = promise.which === "either" ? [1, -1] : [promise.which === "highest" ? 1 : -1];
        const turns = signs.some((sign) => {
          const best = Math.max(...near.map((second) => sign * place(clamp(second, film.interval))));
          // A quarter of a second away lies past the turn and short of the next one.
          const sides = [time - BESIDE, time + BESIDE].map((second) => best - sign * place(clamp(second, film.interval)));
          return Math.max(...sides) > Tolerance.FILM_REFINEMENT && Math.min(...sides) >= 0;
        });
        if (!turns) missed.push(time);
      }
      return {
        name, passed: promise.instants.length > 0 && missed.length === 0,
        detail: missed.length === 0 ? `at ${promise.instants.length} instants` : listed(missed, "instants without a turn"),
      };
    }
    case "lands": {
      const falls: number[] = [];
      for (const point of promise.points) {
        const axes = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }].map((axis) => film.place(point, axis));
        let prior: readonly number[] | undefined;
        let moving = false;
        for (const time of grid(film.instant(promise.during.from), film.instant(promise.during.to))) {
          const at = axes.map((axis) => axis(time));
          const step = prior === undefined ? 0 : Math.hypot(...at.map((value, i) => value - prior![i]!));
          if (step > Tolerance.FILM_REFINEMENT) moving = true;
          else if (moving) {
            falls.push(time);
            moving = false;
          }
          prior = at;
        }
      }
      const within = promise.within ?? FRAME;
      const instants = promise.instants.map(film.instant);
      const passed = instants.length > 0 && falls.length === instants.length &&
        instants.every((time) => falls.some((fall) => Math.abs(fall - time) <= within)) &&
        falls.every((fall) => instants.some((time) => Math.abs(fall - time) <= within));
      return { name, passed, detail: `${listed(falls, "landings")} for ${listed(instants, "instants")}` };
    }
    case "fastest": {
      const axes = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }].map((axis) => film.place(promise.point, axis));
      const { start, end } = film.interval;
      let best = { speed: 0, time: start };
      let prior: { at: readonly number[]; time: number } | undefined;
      for (const time of grid(start, end)) {
        const at = axes.map((axis) => axis(time));
        if (prior !== undefined && time > prior.time) {
          const speed = Math.hypot(...at.map((value, i) => value - prior!.at[i]!)) / (time - prior.time);
          if (speed > best.speed) best = { speed, time: (time + prior.time) / 2 };
        }
        prior = { at, time };
      }
      const from = film.instant(promise.during.from);
      const to = film.instant(promise.during.to);
      return {
        name, passed: best.speed > 0 && from <= best.time && best.time <= to &&
          (promise.maximum === undefined || best.speed <= promise.maximum),
        detail: `${best.speed.toFixed(2)} m/s at ${best.time.toFixed(3)} s (${from.toFixed(3)} to ${to.toFixed(3)} s)`,
      };
    }
  }
}

export namespace judgeMotionFeatureCount {
  export type Promise =
    | IMotionFeaturePromise.ITouches
    | IMotionFeaturePromise.ICircles
    | IMotionFeaturePromise.IExtreme
    | IMotionFeaturePromise.ILands
    | IMotionFeaturePromise.IFastest
    | IMotionFeaturePromise.ISwings;

  /** The readings of one film; each throws when the film does not hold it. */
  export interface IFilm {
    interval: IAutoMovieMotionInterval;
    instant(at: IMotionFeatureCase.Instant): number;
    /** The signed place of a point along a direction, metres. */
    place(point: IMotionFeaturePoint, along: IAutoMovieVector3): (filmSecond: number) => number;
    /** The metres between two points, or off the surface of the second. */
    gap(a: IMotionFeaturePoint, b: IMotionFeaturePoint, on?: "surface"): (filmSecond: number) => number;
  }
}

/** One film frame at 24 a second. */
const FRAME: number = 1 / 24;

/** Seconds to either side at which a turning point must have been left. */
const BESIDE: number = 0.125;

/** The turn from one reading to the next, radians, which no circle reaches: some forty rounds a second. */
const THROUGH: number = 0.75 * Math.PI;

/** Readings a second, four to a film frame. */
const RATE: number = 96;

function grid(from: number, to: number): number[] {
  const times: number[] = [];
  for (let i = 0; from + i / RATE < to; ++i) times.push(from + i / RATE);
  times.push(to);
  return times;
}

function clamp(time: number, { start, end }: IAutoMovieMotionInterval): number {
  return Math.min(end, Math.max(start, time));
}

/** Two unit vectors that span the plane seen along a direction. */
function across({ x, y, z }: IAutoMovieVector3): [IAutoMovieVector3, IAutoMovieVector3] {
  const u = Math.abs(y) > Math.SQRT1_2 ? { x: 0, y: -z, z: y } : { x: z, y: 0, z: -x };
  const length = Math.hypot(u.x, u.y, u.z);
  const unit = { x: u.x / length, y: u.y / length, z: u.z / length };
  return [unit, {
    x: y * unit.z - z * unit.y,
    y: z * unit.x - x * unit.z,
    z: x * unit.y - y * unit.x,
  }];
}

function listed(times: readonly number[], what: string): string {
  return `${times.length} ${what}${times.length === 0 ? "" : ` at ${times.map((time) => time.toFixed(2)).join(", ")} s`}`;
}
