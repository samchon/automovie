import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieExportError, IAutoMovieQuaternion } from "@automovie/interface";

import type { IGltfTrack } from "./IGltfTrack";
import { gltfTrackError } from "./gltfTrackError";
import { prepareGltfArc } from "./prepareGltfArc";

/**
 * Compare both curves at the union of their knots. Between successive knots
 * an affine vector difference has a convex norm, so its maximum occurs at a
 * knot. Quaternion slerp and sampled evaluators receive no continuous proof.
 */
export function measureGltfRetiming(
  track: IGltfTrack,
  start: number,
  source: readonly number[],
  times: Float32Array,
  data: Float32Array,
  sample: (time: number) => number[] | IAutoMovieExportError,
): IAutoMovieExportError | null {
  const width: number = track.width;
  const actual: number[] = new Array<number>(width);
  const expected: number[] = new Array<number>(width);
  let i: number = 0;
  let j: number = 0;
  while (i < source.length || j < times.length) {
    const a: number = i < source.length ? source[i]! - start : Infinity;
    const b: number = j < times.length ? times[j]! : Infinity;
    const instant: number = Math.min(a, b);
    if (instant > source[source.length - 1]! - start) break;
    const l: number = Math.max(0, i - 1);
    const r: number = Math.min(i, source.length - 1);
    const previous: number = Math.max(0, j - 1);
    const next: number = Math.min(j, times.length - 1);
    const from: number = source[l]! - start;
    const to: number = source[r]! - start;
    const sourceRatio: number = from === to ? 0 : (instant - from) / (to - from);
    const targetRatio: number = previous === next ? 0 :
      (instant - times[previous]!) / (times[next]! - times[previous]!);
    const left: number[] = track.keys.get(source[l]!)!;
    const right: number[] = track.keys.get(source[r]!)!;
    if (track.channel.path === "rotation") {
      interpolate(expected, quaternion(left, 0), quaternion(right, 0), sourceRatio);
      interpolate(actual, quaternion(data, 4 * previous), quaternion(data, 4 * next), targetRatio);
    } else {
      for (let axis: number = 0; axis < width; ++axis) {
        const x: number = data[width * previous + axis]!;
        expected[axis] = left[axis]! + sourceRatio * (right[axis]! - left[axis]!);
        actual[axis] = x + targetRatio * (data[width * next + axis]! - x);
      }
    }
    const reference: number[] | IAutoMovieExportError = track.channel.interpolation === "sampled" ? sample(start + instant) : expected;
    if (!Array.isArray(reference)) return reference;
    const residual: number = gltfTrackError(track, actual, reference);
    if (residual > (track.residual ?? 0)) {
      track.residual = residual;
      track.witness = start + instant;
    }
    if (a === instant) ++i;
    if (b === instant) ++j;
  }
  return null;

  function quaternion(array: ArrayLike<number>, offset: number): IAutoMovieQuaternion {
    return AutoMovieCoreQuaternion.normalize({
      x: array[offset]!, y: array[offset + 1]!, z: array[offset + 2]!, w: array[offset + 3]!,
    });
  }

  function interpolate(target: number[], a: IAutoMovieQuaternion, b: IAutoMovieQuaternion, ratio: number): void {
    const q: IAutoMovieQuaternion = prepareGltfArc(a, b)(ratio);
    target[0] = q.x;
    target[1] = q.y;
    target[2] = q.z;
    target[3] = q.w;
  }
}
