import {
  AutoMovieGeometryAnimationChannelsOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IMeasuredTrack } from "./IMeasuredTrack";
import type { ITrackWitness } from "./ITrackWitness";
import { readTrackTurn } from "./readTrackTurn";

type Turn = (ratio: number) => IAutoMovieQuaternion;

/**
 * Play the written curve at every observed instant between the keys.
 *
 * The declared law is checked apart from the rounding of the file. A straight turn
 * keeps its law on the exact arc, which the file means, and on the normalized chord
 * that the playback of the engine takes for near ends.
 */
export function replayTrack(track: IMeasuredTrack): {
  /** Null where no observation differs. */
  readonly worst: ITrackWitness | null;
  /** Whether the file differs by more than another order of the same arithmetic. */
  readonly changed: boolean;
  /** Clip second of the first observation that the declared law does not give. */
  readonly contradiction: number | null;
} {
  const { width, start, seconds, keys, times, data, spline, measure, interpolation }: IMeasuredTrack = track;
  const { measureChannelDifference } = AutoMovieGeometryAnimationChannelsOperations;
  const sampled: boolean = track.law === "sampled";
  const turns: boolean = measure === "turn";
  const own: ReadonlySet<number> = new Set(seconds);
  const actual: number[] = new Array<number>(width);
  const declared: number[] = new Array<number>(width);
  // Refinement can revisit an interval out of order. Binary32 rounding
  // moves both keys and times, so keep the source and recipient arcs apart.
  const packedArcs: Map<number, Turn> = new Map();
  const sourceArcs: Map<number, readonly Turn[]> = new Map();
  let maximum: number = 0;
  let second: number | null = null;
  let changed: boolean = false;
  let contradiction: number | null = null;
  for (const [time, value] of track.observed) if (!own.has(time)) check(time, value);
  return {
    worst: second === null ? null : { maximum, second },
    changed,
    contradiction,
  };

  function check(time: number, observed: ArrayLike<number>): void {
    const elapsed: number = time - start;
    const left: number = floorKey(times, elapsed);
    const right: number = Math.min(left + 1, times.length - 1);
    const duration: number = times[right]! - times[left]!;
    const ratio: number = duration === 0
      ? 0
      : (elapsed - times[left]!) / duration;
    if (interpolation === "STEP")
      for (let k: number = 0; k < width; ++k) actual[k] = data[width * left + k]!;
    else if (interpolation === "CUBICSPLINE")
      hermite(
        actual,
        data.subarray(3 * width * left, 3 * width * (left + 1)),
        data.subarray(3 * width * right, 3 * width * (right + 1)),
        duration,
        ratio,
      );
    else if (turns) {
      let arc: Turn | undefined = packedArcs.get(left);
      if (arc === undefined) {
        arc = AutoMovieGeometryQuaternion.prepareArc(
          readTrackTurn(data, width * left),
          readTrackTurn(data, width * right),
        );
        packedArcs.set(left, arc);
      }
      write(actual, arc(ratio));
    } else
      straight(
        actual,
        data.subarray(width * left, width * (left + 1)),
        data.subarray(width * right, width * (right + 1)),
        ratio,
      );
    if (!sampled && !agrees(time, observed)) contradiction ??= time;
    const residual: number = measureChannelDifference(measure, actual, observed);
    // Two exact evaluations of the same packed affine segment can round
    // differently in binary64. Preserve the encoding status only on exact
    // agreement with an equivalent evaluation order. Keep every residual
    // in the budget, including the smaller ones after a larger witness.
    if (residual > 0 && !changed) {
      changed = interpolation !== "LINEAR" || turns ||
        seconds[left]! - start !== times[left] || seconds[right]! - start !== times[right];
      for (let k: number = 0; k < width && !changed; ++k) {
        const x: number = data[left * width + k]!;
        const y: number = data[right * width + k]!;
        const value: number = observed[k]!;
        changed = value !== actual[k] && value !== (1 - ratio) * x + ratio * y &&
          value !== x + (elapsed - times[left]!) * (y - x) / duration;
      }
    }
    if (residual > maximum) {
      maximum = residual;
      second = time;
    }
  }

  /**
   * Tell whether the declared law gives an observed value.
   *
   * The scale of the arithmetic of two evaluations tells noise from another
   * motion. Hermite needs fewer than 32 scalar operations per component. Two
   * evaluation orders and a three-component norm motivate this conservative
   * screen. It never discounts the measured residual or certifies an error bound.
   */
  function agrees(time: number, observed: ArrayLike<number>): boolean {
    if (interpolation === "STEP")
      return measureChannelDifference(measure, keys[floorKey(seconds, time)]!, observed) === 0;
    let scale: number = 0;
    if (interpolation === "CUBICSPLINE") {
      const elapsed: number = time - start;
      const lo: number = floorKey(spline!.times, elapsed);
      const hi: number = Math.min(lo + 1, spline!.times.length - 1);
      const span: number = spline!.times[hi]! - spline!.times[lo]!;
      scale = hermite(
        declared,
        spline!.values[lo]!,
        spline!.values[hi]!,
        span,
        span === 0 ? 0 : (elapsed - spline!.times[lo]!) / span,
      );
      // Dividing a short polynomial by its length magnifies its rounding.
      if (turns)
        scale /= AutoMovieGeometryMath.hypot(
          declared[0]!,
          declared[1]!,
          declared[2]!,
          declared[3]!,
        );
      return near();
    }
    const lo: number = floorKey(seconds, time);
    const hi: number = Math.min(lo + 1, seconds.length - 1);
    const a: ArrayLike<number> = keys[lo]!;
    const b: ArrayLike<number> = keys[hi]!;
    const ratio: number = lo === hi
      ? 0
      : (time - seconds[lo]!) / (seconds[hi]! - seconds[lo]!);
    for (let k: number = 0; k < width; ++k)
      scale = Math.max(scale, Math.abs(a[k]!) + Math.abs(b[k]!));
    if (!turns) {
      straight(declared, a, b, ratio);
      return near();
    }
    let ways: readonly Turn[] | undefined = sourceArcs.get(lo);
    if (ways === undefined) {
      const from: IAutoMovieQuaternion = readTrackTurn(a);
      const to: IAutoMovieQuaternion = readTrackTurn(b);
      ways = [
        AutoMovieGeometryQuaternion.prepareArc(from, to),
        AutoMovieGeometryQuaternion.prepareSlerp(from, to),
      ];
      sourceArcs.set(lo, ways);
    }
    return ways.some((way): boolean => {
      write(declared, way(ratio));
      return near();
    });

    function near(): boolean {
      return measureChannelDifference(measure, declared, observed) <=
        64 * Number.EPSILON * scale;
    }
  }

  /** Evaluate a cubic between two keys of tangent, value and tangent, and answer with the scale of its terms. */
  function hermite(
    target: number[],
    a: ArrayLike<number>,
    b: ArrayLike<number>,
    duration: number,
    u: number,
  ): number {
    let scale: number = 0;
    const v: number = 1 - u;
    for (let k: number = 0; k < width; ++k) {
      const x: number = a[width + k]!;
      const y: number = b[width + k]!;
      const m: number = duration * a[2 * width + k]!;
      const n: number = duration * b[k]!;
      scale = Math.max(scale, Math.abs(x) + Math.abs(y) + Math.abs(m) + Math.abs(n));
      target[k] = v * v * ((1 + 2 * u) * x + u * m) + u * u * ((1 + 2 * v) * y - v * n);
    }
    return scale;
  }

  function straight(
    target: number[],
    a: ArrayLike<number>,
    b: ArrayLike<number>,
    u: number,
  ): void {
    for (let k: number = 0; k < width; ++k)
      target[k] = a[k]! + u * (b[k]! - a[k]!);
  }

  function write(target: number[], { x, y, z, w }: IAutoMovieQuaternion): void {
    target[0] = x;
    target[1] = y;
    target[2] = z;
    target[3] = w;
  }
}

/** The last key at or before an instant, or the first one. */
function floorKey(keys: ArrayLike<number>, time: number): number {
  let lo: number = 0;
  let hi: number = keys.length;
  while (lo + 1 < hi) {
    const mid: number = Math.floor((lo + hi) / 2);
    if (keys[mid]! <= time) lo = mid;
    else hi = mid;
  }
  return lo;
}
