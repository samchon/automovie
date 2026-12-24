import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieExportError,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { DELIVERY_PROPERTIES } from "./DELIVERY_PROPERTIES";
import type { IDeliveryTrack } from "./IDeliveryTrack";
import { prepareDeliveryArc } from "./prepareDeliveryArc";
import { trackResidual } from "./trackResidual";

/**
 * Compare both curves at the union of their knots. Between successive knots
 * an affine vector difference has a convex norm, so its maximum occurs at a
 * knot. Quaternion slerp and sampled evaluators receive no continuous proof.
 */
export function measureDeliveryRetiming(
  track: IDeliveryTrack,
  start: number,
  source: readonly number[],
  times: Float32Array,
  data: Float32Array,
  sample: (time: number) => number[] | IAutoMovieExportError,
): IAutoMovieExportError | null {
  const width: number = track.width;
  const turns: boolean = DELIVERY_PROPERTIES[track.channel.path].measure ===
    "turn";
  const actual: number[] = new Array<number>(width);
  const expected: number[] | undefined = track.channel.interpolation === "sampled"
    ? undefined
    : new Array<number>(width);
  let i: number = 0;
  let j: number = 0;
  while (i < source.length || j < times.length) {
    const a: number = i < source.length ? source[i]! - start : Infinity;
    const b: number = j < times.length ? times[j]! : Infinity;
    const instant: number = Math.min(a, b);
    if (instant > source[source.length - 1]! - start) break;
    const previous: number = Math.max(0, j - 1);
    const next: number = Math.min(j, times.length - 1);
    const targetRatio: number = previous === next
      ? 0
      : (instant - times[previous]!) / (times[next]! - times[previous]!);
    // Sampled tracks compare against the evaluator itself, never a chord of
    // the two neighboring observations. Only direct laws need source keys.
    if (expected) {
      const l: number = Math.max(0, i - 1);
      const r: number = Math.min(i, source.length - 1);
      const from: number = source[l]! - start;
      const to: number = source[r]! - start;
      const sourceRatio: number = from === to
        ? 0
        : (instant - from) / (to - from);
      const left: number[] = track.keys.get(source[l]!)!;
      const right: number[] = track.keys.get(source[r]!)!;
      if (turns)
        interpolate(expected, quaternion(left, 0), quaternion(right, 0), sourceRatio);
      else for (let axis: number = 0; axis < width; ++axis)
        expected[axis] =
          left[axis]! + sourceRatio * (right[axis]! -
          left[axis]!);
    }
    if (turns)
      interpolate(actual, quaternion(data, 4 * previous), quaternion(data, 4 * next), targetRatio);
    else for (let axis: number = 0; axis < width; ++axis) {
      const x: number = data[width * previous + axis]!;
      actual[axis] = x + targetRatio * (data[width * next + axis]! - x);
    }
    const reference: number[] | IAutoMovieExportError = expected ??
      sample(start + instant);
    if (!Array.isArray(reference)) return reference;
    const residual: number = trackResidual(
      track.channel.path,
      actual,
      reference,
    );
    if (residual > (track.residual ?? 0)) {
      track.residual = residual;
      track.witness = start + instant;
    }
    if (a === instant) ++i;
    if (b === instant) ++j;
  }
  return null;

  function quaternion(
    array: ArrayLike<number>,
    offset: number,
  ): IAutoMovieQuaternion {
    return AutoMovieGeometryQuaternion.normalize({
      x: array[offset]!,
      y: array[offset + 1]!,
      z: array[offset + 2]!,
      w: array[offset + 3]!,
    });
  }

  function interpolate(
    target: number[],
    a: IAutoMovieQuaternion,
    b: IAutoMovieQuaternion,
    ratio: number,
  ): void {
    const q: IAutoMovieQuaternion = prepareDeliveryArc(a, b)(ratio);
    target[0] = q.x;
    target[1] = q.y;
    target[2] = q.z;
    target[3] = q.w;
  }
}
