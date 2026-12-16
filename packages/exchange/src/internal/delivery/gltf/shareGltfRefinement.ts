import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieExportError, IAutoMovieQuaternion } from "@automovie/interface";

import type { IGltfTrack } from "./IGltfTrack";
import { gltfTrackError } from "./gltfTrackError";
import { prepareGltfArc } from "./prepareGltfArc";

/**
 * A sibling's finer grid can reveal an error between a track's probes.
 * Borrow only a verified split of the same interval. Validate each new
 * child on its own grid. A child may itself need a finer grid than its
 * sibling had, so revisit the affected spans before packing the curves.
 */
export function shareGltfRefinement(
  tracks: readonly IGltfTrack[],
  start: number,
  samples: ReadonlyMap<number, number[][]>,
  splits: ReadonlyMap<number, ReadonlyMap<number, number>>,
  verify: (slot: number, interval: readonly [number, number, number]) => IAutoMovieExportError | null,
  dirty: ReadonlySet<number> | undefined,
): IAutoMovieExportError | null {
  const times: number[] = Array.from(samples.keys()).sort((a: number, b: number): number => a - b);
  for (const [slot, track] of tracks.entries()) {
    if (dirty && !dirty.has(slot)) continue;
    const keys: number[] = Array.from(track.keys.keys()).sort((a: number, b: number): number => a - b);
    const estimate: number[] = new Array<number>(track.width);
    let cursor: number = 0;
    for (let i: number = 1; i < keys.length; ++i) {
      const left: number = keys[i - 1]!;
      const right: number = keys[i]!;
      const middle: number | undefined = splits.get(left)?.get(right);
      if (middle === undefined) continue;
      const a: number[] = track.keys.get(left)!;
      const b: number[] = track.keys.get(right)!;
      const lo: number = Math.fround(left - start);
      const hi: number = Math.fround(right - start);
      const turn: ReturnType<typeof prepareGltfArc> | null = track.channel.path === "rotation"
        ? prepareGltfArc(rotation(a), rotation(b)) : null;
      while (cursor < times.length && times[cursor]! <= left) ++cursor;
      for (; cursor < times.length && times[cursor]! < right; ++cursor) {
        const t: number = times[cursor]!;
        const u: number = (t - start - lo) / (hi - lo);
        if (!(u > 0 && u < 1)) continue;
        if (turn) {
          const q: IAutoMovieQuaternion = turn(u);
          estimate[0] = q.x;
          estimate[1] = q.y;
          estimate[2] = q.z;
          estimate[3] = q.w;
        } else for (let k: number = 0; k < track.width; ++k) {
          const x: number = Math.fround(a[k]!);
          estimate[k] = x + u * (Math.fround(b[k]!) - x);
        }
        if (gltfTrackError(track, estimate, samples.get(t)![slot]!) <= track.tolerance!) continue;
        track.keys.set(middle, samples.get(middle)![slot]!);
        // The final replay measures every non-key observation against the new chords.
        delete track.residual;
        delete track.witness;
        const failure: IAutoMovieExportError | null = verify(slot, [left, middle, right]);
        if (failure) return failure;
        break;
      }
    }
  }
  return null;

  function rotation(value: number[]): IAutoMovieQuaternion {
    return AutoMovieCoreQuaternion.normalize({
      x: Math.fround(value[0]!), y: Math.fround(value[1]!), z: Math.fround(value[2]!), w: Math.fround(value[3]!),
    });
  }
}
