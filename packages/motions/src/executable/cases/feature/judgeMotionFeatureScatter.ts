import type { IAutoMovieCompilerMotion as Motion, IAutoMovieVector3 } from "@automovie/interface";

import type { IMotionCaptureCase } from "../../internal/IMotionCaptureCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/** Measure how far repeats of one act differ, alone or against other repeats. */
export function judgeMotionFeatureScatter(
  promise: IMotionFeaturePromise.IScatter,
  film: judgeMotionFeatureScatter.IFilm,
): IMotionCaptureCase.IVerdict {
  const { what: name, minimum, maximum } = promise;
  if (minimum === undefined && maximum === undefined) return { name, passed: false, detail: "the promise states no bound" };
  const own = spread(promise.of);
  const others = promise.against === undefined ? undefined : spread(promise.against);
  if (others !== undefined && others.unit !== own.unit)
    return { name, passed: false, detail: `${own.unit} against ${others.unit}` };
  if (others?.value === 0) return { name, passed: false, detail: "the repeats it is compared with do not differ" };
  const value = others === undefined ? own.value : own.value / others.value;
  const bounds = [minimum === undefined ? [] : `at least ${minimum}`, maximum === undefined ? [] : `at most ${maximum}`].flat().join(", ");
  return {
    name,
    passed: (minimum === undefined || value >= minimum) && (maximum === undefined || value <= maximum),
    detail: others === undefined
      ? `${own.value.toFixed(5)} ${own.unit} (${bounds})`
      : `${own.value.toFixed(5)} against ${others.value.toFixed(5)} ${own.unit}, ${value.toFixed(2)} times (${bounds})`,
  };

  function spread(repeats: IMotionFeaturePromise.IRepeats): { value: number; unit: "m" | "s" } {
    const request: Parameters<Motion["audit"]["dispersion"]>[0] = repeats.type === "spans"
      ? { unit: "s", values: repeats.spans.map(({ from, to }) => film.instant(to) - film.instant(from)) }
      : { unit: "m", values: repeats.places.map(({ point, on, at }) => place(point, on, film.instant(at))) };
    if (request.values.length < 2) throw new Error(`${name} needs at least two repeats`);
    const result = film.dispersion(request);
    if (!result.success) throw new Error(JSON.stringify(result.errors));
    return { value: result.value, unit: repeats.type === "spans" ? "s" : "m" };
  }

  /** The way from one point to another at a second, along the axes of the world. */
  function place(point: IMotionFeaturePoint, on: IMotionFeaturePoint | undefined, filmSecond: number): IAutoMovieVector3 {
    const [x, y, z] = AXES.map((axis) =>
      film.place(point, axis)(filmSecond) - (on === undefined ? 0 : film.place(on, axis)(filmSecond)));
    return { x: x!, y: y!, z: z! };
  }
}

export namespace judgeMotionFeatureScatter {
  /** What the film answers. A reading it does not hold throws. */
  export interface IFilm {
    instant(at: IMotionFeatureCase.Instant): number;
    place(point: IMotionFeaturePoint, along: IAutoMovieVector3): (filmSecond: number) => number;
    dispersion: Motion["audit"]["dispersion"];
  }
}

const AXES: readonly IAutoMovieVector3[] = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }];
