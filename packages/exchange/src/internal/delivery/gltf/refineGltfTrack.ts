import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieExportError, IAutoMovieQuaternion } from "@automovie/interface";

import { exportError } from "../admission/exportError";
import type { IGltfTrack } from "./IGltfTrack";
import { gltfTrackError } from "./gltfTrackError";
import { prepareGltfArc } from "./prepareGltfArc";

/**
 * Refine a continuous sampled channel in source seconds. Check the quarter
 * points as well as the midpoint so a crossing at the midpoint cannot hide
 * both lobes. No finite check set proves a continuous bound for a black box.
 */
export function refineGltfTrack(
  track: IGltfTrack,
  start: number,
  tolerance: number,
  sample: (time: number) => number[] | IAutoMovieExportError,
  clip: string,
  split?: (left: number, right: number, middle: number) => void,
  borrowed?: readonly [number, number, number],
): IAutoMovieExportError | null {
  // The midpoint of a child is the parent's observed quarter point.
  // Recomputing its seconds via the rounded pivot can differ by an ulp.
  const stack: [number, number, number, number[] | undefined][] = [];
  if (borrowed) {
    // The parent passed its own probes but failed a sibling's observation.
    // Reuse its original quarters as the children's exact midpoint clocks.
    const [left, middle, right] = borrowed;
    const first: number = left + 0.25 * (right - left);
    const last: number = left + 0.75 * (right - left);
    const a: number[] | IAutoMovieExportError = sample(first);
    if (!Array.isArray(a)) return a;
    const b: number[] | IAutoMovieExportError = sample(last);
    if (!Array.isArray(b)) return b;
    stack.push([middle, right, last, b], [left, middle, first, a]);
  } else {
    const keys: number[] = Array.from(track.keys.keys());
    for (let i: number = keys.length - 1; i > 0; --i)
      stack.push([keys[i - 1]!, keys[i]!, 0, undefined]);
  }
  const estimate: number[] = new Array<number>(track.width);
  const points: number[] = [];
  const ratios: number[] = [];
  const rows: number[][] = [];
  while (stack.length) {
    const [left, right, pivot, inherited] = stack.pop()!;
    const a: number[] = track.keys.get(left)!;
    const b: number[] = track.keys.get(right)!;
    const first: number = Math.fround(left - start);
    const last: number = Math.fround(right - start);
    if (!Number.isFinite(last) || first >= last)
      return exportError("interval", address(), right, "Two distinct encoded instants",
        "Time precision leaves the interpolation error unresolved.", "Change the time origin or split the clip.");
    // Establish that the entire verification grid is usable before asking
    // the provider for a pose. A shot evaluator can resolve many joints.
    for (let i: number = 0; i < 3; ++i) {
      const time: number = i === 1 && inherited !== undefined ? pivot : left + (i + 1) * 0.25 * (right - left);
      if (!(time > left && time < right))
        return exportError("interval", address(), time, "Distinct verification instants",
          "The source clock cannot resolve this interval.", "Change the time origin.");
      const ratio: number = (time - start - first) / (last - first);
      if (!(ratio > 0 && ratio < 1))
        return exportError("interval", address(), time, "An interior encoded sample",
          `Rounding moved the check outside the encoded interval for [${left}, ${right}] seconds.`,
          "Check continuity at this interval or use a closer local time origin.");
      points[i] = time;
      ratios[i] = ratio;
    }
    const slerp: ReturnType<typeof prepareGltfArc> | null = track.channel.path === "rotation"
      ? prepareGltfArc(quaternion(a), quaternion(b)) : null;
    let worst: number = 0;
    let witness: number = left;
    for (let i: number = 0; i < 3; ++i) {
      const time: number = points[i]!;
      const value: number[] | IAutoMovieExportError = i === 1 && inherited !== undefined ? inherited : sample(time);
      if (!Array.isArray(value)) return value;
      rows[i] = value;
      const ratio: number = ratios[i]!;
      if (slerp) {
        const q: IAutoMovieQuaternion = slerp(ratio);
        estimate[0] = q.x;
        estimate[1] = q.y;
        estimate[2] = q.z;
        estimate[3] = q.w;
      } else
        for (let i: number = 0; i < track.width; ++i) {
          const x: number = Math.fround(a[i]!);
          estimate[i] = x + ratio * (Math.fround(b[i]!) - x);
        }
      const residual: number = gltfTrackError(track, estimate, value);
      if (residual > worst) {
        worst = residual;
        witness = time;
      }
    }
    if (worst > tolerance) {
      const middle: number = points[1]!;
      track.keys.set(middle, rows[1]!);
      split?.(left, right, middle);
      stack.push([middle, right, points[2]!, rows[2]!], [left, middle, points[0]!, rows[0]!]);
    } else if (worst > (track.residual ?? 0)) {
      track.residual = worst;
      track.witness = witness;
    }
  }
  return null;

  function address(): string {
    return JSON.stringify(["clip", clip, ...track.channel.source, track.channel.path]);
  }

  function quaternion(value: number[]): IAutoMovieQuaternion {
    return AutoMovieCoreQuaternion.normalize({
      x: Math.fround(value[0]!), y: Math.fround(value[1]!),
      z: Math.fround(value[2]!), w: Math.fround(value[3]!),
    });
  }
}
