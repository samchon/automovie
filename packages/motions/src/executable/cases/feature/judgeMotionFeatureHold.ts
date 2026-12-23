import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import type { IMotionCaptureCase } from "../../internal/IMotionCaptureCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { listMotionFeatureTimes } from "./listMotionFeatureTimes";
import { prepareMotionFeaturePoint } from "./prepareMotionFeaturePoint";

/** Measure how a hand opens for a thing, closes on it and keeps it. */
export function judgeMotionFeatureHold(
  name: string,
  promise: judgeMotionFeatureHold.Promise,
  { motion, film, first, subject, instant, shapes }: judgeMotionFeatureHold.IFilm,
): IMotionCaptureCase.IVerdict {
  function verdict(passed: boolean, detail: string): IMotionCaptureCase.IVerdict {
    return { name, passed, detail };
  }
  switch (promise.type) {
    case "widest": {
      const [from, to, open, close] = [promise.during.from, promise.during.to, promise.inside.from, promise.inside.to].map(instant);
      const missing = [from, to, open, close].find((time) => typeof time === "string");
      if (missing !== undefined) return verdict(false, String(missing));
      const peak = motion.audit.compareFrames(film, {
        first: prepareMotionFeaturePoint(promise.a, first), second: prepareMotionFeaturePoint(promise.b, first), measure: "distance",
        at: { interval: { start: Number(from), end: Number(to) }, rate: { numerator: 240, denominator: 1 } },
      });
      if (!peak.success) return verdict(false, JSON.stringify(peak.errors));
      const { value, filmSecond } = peak.value;
      return verdict(
        Number(open) <= filmSecond && filmSecond <= Number(close),
        `${(1000 * value).toFixed(1)} mm at ${filmSecond.toFixed(3)} s, asked from ${Number(open).toFixed(3)} to ${Number(close).toFixed(3)} s`,
      );
    }
    case "stays": {
      const [from, to] = [instant(promise.during.from), instant(promise.during.to)];
      if (typeof from === "string") return verdict(false, from);
      if (typeof to === "string") return verdict(false, to);
      const drift = motion.audit.compareFrames(film, {
        first: prepareMotionFeaturePoint(promise.point, first), second: prepareMotionFeaturePoint(promise.on, first), measure: "drift",
        at: { interval: { start: from, end: to }, rate: { numerator: 24, denominator: 1 } },
      });
      if (!drift.success) return verdict(false, JSON.stringify(drift.errors));
      const { value, filmSecond } = drift.value;
      const maximum = promise.within ?? Tolerance.FILM_REFINEMENT;
      return verdict(value <= maximum, `${(1000 * value).toFixed(2)} mm at ${filmSecond.toFixed(3)} s (at most ${1000 * maximum} mm)`);
    }
    case "wraps": {
      const body = shapes?.(promise.prop) ?? [];
      if (body.length === 0) return verdict(false, `the case shows no shape of ${promise.prop}`);
      const times = listMotionFeatureTimes(film, promise.during, first);
      if (typeof times === "string") return verdict(false, times);
      let farthest = { value: -Infinity, where: "" };
      let deepest = { value: Infinity, where: "" };
      for (const filmSecond of times)
        for (const [digit, bones] of Object.entries(digitsOf(promise.side))) {
          // The nearest of the shapes is the one the digit lies on.
          let nearest = Infinity;
          for (const shape of body) {
            const gap = motion.audit.rigidGap(film, { subject, prop: promise.prop, shape, bones, instant: { filmSecond } });
            if (!gap.success) return verdict(false, JSON.stringify(gap.errors));
            nearest = Math.min(nearest, gap.value);
          }
          const read = { value: nearest, where: `${digit.toLowerCase()} at ${filmSecond.toFixed(3)} s` };
          if (nearest > farthest.value) farthest = read;
          if (nearest < deepest.value) deepest = read;
        }
      return verdict(
        farthest.value <= Tolerance.FILM_RIGID && deepest.value >= -Tolerance.FILM_REFINEMENT,
        `${(1000 * deepest.value).toFixed(1)} mm (${deepest.where}) to ${(1000 * farthest.value).toFixed(1)} mm (${farthest.where})`,
      );
    }
    case "clears": {
      const body = shapes?.(promise.prop) ?? [];
      if (body.length === 0) return verdict(false, `the case shows no shape of ${promise.prop}`);
      const [from, to] = [instant(promise.during.from), instant(promise.during.to)];
      if (typeof from === "string") return verdict(false, from);
      if (typeof to === "string") return verdict(false, to);
      let [rigid, self] = [0, 0];
      for (const shape of body) {
        const depth = motion.audit.penetration(film, {
          subject, prop: promise.prop, shape, bones: promise.bones,
          interval: { start: from, end: to }, rate: { numerator: 48, denominator: 1 }, instants: [],
        });
        if (!depth.success) return verdict(false, JSON.stringify(depth.errors));
        rigid = Math.max(rigid, depth.value.rigid);
        self = Math.max(self, depth.value.self);
      }
      return verdict(
        rigid <= Tolerance.FILM_RIGID && self <= Tolerance.FILM_SELF,
        `${(1000 * rigid).toFixed(1)} mm into ${promise.prop} (at most ${1000 * Tolerance.FILM_RIGID}), ${(1000 * self).toFixed(1)} mm into the body (at most ${1000 * Tolerance.FILM_SELF})`,
      );
    }
  }
}

export namespace judgeMotionFeatureHold {
  export type Promise =
    | IMotionFeaturePromise.IWidest
    | IMotionFeaturePromise.IStays
    | IMotionFeaturePromise.IWraps
    | IMotionFeaturePromise.IClears;

  /** The film and who is read in it. */
  export interface IFilm {
    motion: Motion;
    film: Reader;

    /** The first performer, whose events and points need no name. */
    first: string;

    /** The performer the promise is about. */
    subject: string;

    /** The film's second of an instant, or why it has none. */
    instant(at: IMotionFeatureCase.Instant): number | string;

    /** The shapes a prop is shown with, in its own frame. */
    shapes?: (prop: string) => readonly IAutoMoviePhysicalShape[];
  }
}

/** The segments of each digit from its root. The thumb begins with its metacarpal. */
function digitsOf(side: AutoMovieHumanSide): Readonly<Record<string, readonly AutoMovieHumanoidBone[]>> {
  return {
    Thumb: [`${side}ThumbMetacarpal`, `${side}ThumbProximal`, `${side}ThumbDistal`],
    Index: [`${side}IndexProximal`, `${side}IndexIntermediate`, `${side}IndexDistal`],
    Middle: [`${side}MiddleProximal`, `${side}MiddleIntermediate`, `${side}MiddleDistal`],
    Ring: [`${side}RingProximal`, `${side}RingIntermediate`, `${side}RingDistal`],
    Little: [`${side}LittleProximal`, `${side}LittleIntermediate`, `${side}LittleDistal`],
  };
}
