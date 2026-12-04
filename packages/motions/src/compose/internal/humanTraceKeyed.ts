import {
  AutoMovieEngineMath,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareReadPreparedVector } from "../../perform/internal/prepareReadPreparedVector";
import type { IHumanKnotTimingLimit } from "../../internal/posture-curves/IHumanKnotTimingLimit";
import { prepareHumanCurve } from "../prepared/prepareHumanCurve";
import type { IHumanTracePathSpan } from "./IHumanTracePathSpan";
import { humanTracePathTime } from "./humanTracePathTime";

/** Prepare the authored hand course with the common stop and pass interpolation. */
export function humanTraceKeyed(
  points: readonly IAutoMovieVector3[],
  times: readonly number[],
  limit: IHumanKnotTimingLimit,
  touch: number,
): humanTraceKeyed.IResult {
  const stops: number[] = [times[0]!];
  const surfaces: IHumanTracePathSpan[] = [];
  for (const section of humanTracePathTime.sections(points, touch)) {
    const end: number = times[section.last]!;
    stops.push(end);
    if (section.surface) surfaces.push({ start: times[section.first]!, end });
  }
  const stopped: ReadonlySet<number> = new Set(stops);
  const curve: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "vector",
    keys: points.map(
      (point: IAutoMovieVector3, i: number): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
        time: times[i]!,
        type: stopped.has(times[i]!) ? "stop" : "pass",
        value: point,
      }),
    ),
  });
  let room: number = Infinity;
  let stretch: number = 1;
  const stride: number = curve.degree + 1;
  for (let i: number = 0; i + 1 < times.length; ++i) {
    const span: number = times[i + 1]! - times[i]!;
    for (let axis: number = 0; axis < 3; ++axis) {
      const offset: number = (3 * i + axis) * stride;
      const velocity: number[] = curve.coefficients
        .slice(offset + 1, offset + stride)
        .map((value: number, power: number): number => (power + 1) * value * span ** power);
      const acceleration: number[] = derivative(velocity).map(
        (value: number): number => value / span,
      );
      const speedRatio: number = peak(velocity) / limit.velocity;
      const accelerationRatio: number = peak(acceleration) / limit.acceleration;
      stretch = Math.max(stretch, speedRatio, Math.sqrt(accelerationRatio));
      // A size draw rescales X and Z, with the lift height fixed.
      if (axis !== 1) room = Math.min(room, 1 / speedRatio, 1 / accelerationRatio);
    }
  }
  return {
    times,
    stops,
    surfaces,
    at: prepareReadPreparedVector(curve),
    room,
    stretch,
  };
}

/** Differentiate a polynomial whose argument is the unit interval. */
function derivative(coefficients: readonly number[]): number[] {
  return coefficients.slice(1).map(
    (value: number, power: number): number => (power + 1) * value,
  );
}

/** The continuous absolute peak occurs at an endpoint or a stationary point. */
function peak(coefficients: readonly number[]): number {
  const roots: number[] = AutoMovieEngineMath.polynomialUnitRoots(
    derivative(coefficients),
  );
  return Math.max(...[0, ...roots, 1].map((u: number): number => Math.abs(
    coefficients.reduceRight((value: number, coefficient: number): number => value * u + coefficient, 0),
  )));
}

/** Prepared read and physical timing margin of the authored stroke. */
export namespace humanTraceKeyed {
  export interface IResult {
    times: readonly number[];
    stops: readonly number[];
    surfaces: readonly IHumanTracePathSpan[];
    at: (time: number) => IAutoMovieVector3;
    room: number;
    stretch: number;
  }
}
