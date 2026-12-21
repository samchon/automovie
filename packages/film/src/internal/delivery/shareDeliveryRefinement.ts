import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieExportError,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IDeliveryTrack } from "./IDeliveryTrack";
import { trackResidual } from "./trackResidual";
import { prepareDeliveryArc } from "./prepareDeliveryArc";

/**
 * A sibling's finer grid can reveal an error between a track's probes.
 * A shared split provides child grids. With unrelated grids, mandatory
 * cuts have independent left and right limit checks. An isolated opaque
 * probe stays a final observation, never a new discontinuity or a key.
 * Validate each new child on its own grid before packing the curves.
 */
export function shareDeliveryRefinement(
  tracks: readonly IDeliveryTrack[],
  start: number,
  samples: ReadonlyMap<number, number[][]>,
  splits: ReadonlyMap<number, ReadonlyMap<number, number>>,
  cuts: readonly number[],
  verify: (
    slot: number,
    interval: readonly [number, number, number, boolean],
  ) => IAutoMovieExportError | null,
  dirty: ReadonlySet<number> | undefined,
): IAutoMovieExportError | null {
  const grid: number[] = Array.from(samples.keys()).sort(
    (a: number, b: number): number => a - b,
  );
  const mandatory: Set<number> = new Set(cuts);
  for (const [slot, track] of tracks.entries()) {
    if (dirty && !dirty.has(slot)) continue;
    const keys: number[] = Array.from(track.keys.keys()).sort(
      (a: number, b: number): number => a - b,
    );
    const estimate: number[] = new Array<number>(track.width);
    let cursor: number = 0;
    for (let i: number = 1; i < keys.length; ++i) {
      const left: number = keys[i - 1]!;
      const right: number = keys[i]!;
      const middle: number | undefined = splits.get(left)?.get(right);
      if (middle === undefined && !cuts.length) continue;
      while (cursor < grid.length && grid[cursor]! <= left) ++cursor;
      if (cursor === grid.length || grid[cursor]! >= right) continue;
      const a: number[] = track.keys.get(left)!;
      const b: number[] = track.keys.get(right)!;
      const lo: number = Math.fround(left - start);
      const hi: number = Math.fround(right - start);
      const turn: ReturnType<typeof prepareDeliveryArc> | null = track.channel.path === "rotation"
        ? prepareDeliveryArc(rotation(a), rotation(b))
        : null;
      let previous: boolean = false;
      for (; cursor < grid.length && grid[cursor]! < right; ++cursor) {
        const t: number = grid[cursor]!;
        const u: number = (t - start - lo) / (hi - lo);
        if (u > 0 && u < 1) {
          // Valid interior ratio on the encoded interval.
        } else continue;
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
        if (
          trackResidual(track.channel.path, estimate, samples.get(t)![slot]!) <=
          track.tolerance!
        ) {
          previous = false;
          continue;
        }
        // With no matching subdivision or checked limit, one isolated
        // observation cannot distinguish an impulse from a narrow tent.
        // Only adjacent failures establish an observed interval. Always
        // charge any solitary witness in the final loss measurement.
        if (middle === undefined && !mandatory.has(t) && !previous) {
          previous = true;
          continue;
        }
        // The final replay measures every non-key observation against the new chords.
        delete track.residual;
        delete track.witness;
        const dyadic: boolean = middle !== undefined || !mandatory.has(t);
        const pivot: number = middle ??
          (dyadic ? left + (right - left) / 2 : t);
        const failure: IAutoMovieExportError | null = verify(slot, [
          left,
          pivot,
          right,
          dyadic,
        ]);
        if (failure) return failure;
        break;
      }
    }
  }
  return null;

  function rotation(value: number[]): IAutoMovieQuaternion {
    return AutoMovieGeometryQuaternion.normalize({
      x: Math.fround(value[0]!),
      y: Math.fround(value[1]!),
      z: Math.fround(value[2]!),
      w: Math.fround(value[3]!),
    });
  }
}
