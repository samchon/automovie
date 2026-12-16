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
): IAutoMovieExportError | null {
  const keys: number[] = Array.from(track.keys.keys());
  // The midpoint of a child is the parent's observed quarter point.
  // Recomputing its seconds via the rounded pivot can differ by an ulp.
  const stack: [number, number, number, number[] | undefined][] = [];
  for (let i: number = keys.length - 1; i > 0; --i)
    stack.push([keys[i - 1]!, keys[i]!, 0, undefined]);
  const estimate: number[] = new Array<number>(track.width);
  const points: number[] = [];
  const rows: number[][] = [];
  while (stack.length) {
    const [left, right, pivot, inherited] = stack.pop()!;
    const a: number[] = track.keys.get(left)!;
    const b: number[] = track.keys.get(right)!;
    const first: number = Math.fround(left - start);
    const last: number = Math.fround(right - start);
    if (!Number.isFinite(last) || first >= last)
      return exportError("interval", "sample", right, "Two distinct encoded instants",
        "Time precision leaves the interpolation error unresolved.", "Change the time origin or split the clip.");
    const slerp: ReturnType<typeof prepareGltfArc> | null = track.channel.path === "rotation"
      ? prepareGltfArc(quaternion(a), quaternion(b)) : null;
    let worst: number = 0;
    let witness: number = left;
    for (let i: number = 0; i < 3; ++i) {
      const reuse: boolean = i === 1 && inherited !== undefined;
      const time: number = reuse ? pivot : left + (i + 1) * 0.25 * (right - left);
      if (!(time > left && time < right))
        return exportError("interval", "sample", time, "Distinct verification instants",
          "The source clock cannot resolve this interval.", "Change the time origin.");
      const value: number[] | IAutoMovieExportError = reuse ? inherited! : sample(time);
      if (!Array.isArray(value)) return value;
      points[i] = time;
      rows[i] = value;
      const ratio: number = (time - start - first) / (last - first);
      if (!(ratio > 0 && ratio < 1))
        return exportError("interval", "sample", time, "An interior encoded sample",
          "Rounding moved the check outside its encoded interval.", "Use a closer local time origin.");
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
      stack.push([middle, right, points[2]!, rows[2]!], [left, middle, points[0]!, rows[0]!]);
    } else if (worst > (track.residual ?? 0)) {
      track.residual = worst;
      track.witness = witness;
    }
  }
  return null;

  function quaternion(value: number[]): IAutoMovieQuaternion {
    return AutoMovieCoreQuaternion.normalize({
      x: Math.fround(value[0]!), y: Math.fround(value[1]!),
      z: Math.fround(value[2]!), w: Math.fround(value[3]!),
    });
  }
}
