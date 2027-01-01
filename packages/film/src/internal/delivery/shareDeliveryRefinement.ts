import {
  AutoMovieGeometryAnimationChannelsOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometrySortedSearchOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieExportError,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IDeliveryTrack } from "./IDeliveryTrack";

const { measureChannelDifference } = AutoMovieGeometryAnimationChannelsOperations;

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
  samples: ReadonlyMap<number, readonly ArrayLike<number>[]>,
  grid: readonly number[],
  clocks: Map<IDeliveryTrack, number[]>,
  splits: ReadonlyMap<number, ReadonlyMap<number, number>>,
  cuts: readonly number[],
  verify: (
    slot: number,
    interval: readonly [number, number, number, boolean],
  ) => IAutoMovieExportError | null,
  dirty: ReadonlySet<number> | undefined,
  onCollision?: (track: IDeliveryTrack, time: number) => void,
): IAutoMovieExportError | null {
  const gridLength: number = grid.length;
  // With one clock, only a chord split by a sibling can fail here. Its
  // endpoints and every inserted key inside it belong to the split tree.
  // Include pivots too, so an already divided parent is never checked again.
  let shared: number[] = [];
  if (!cuts.length) {
    const points = new Set<number>();
    for (const [left, ends] of splits) {
      points.add(left);
      for (const [right, middle] of ends) {
        points.add(right);
        points.add(middle);
      }
    }
    shared = [...points];
    shared.sort((a, b) => a - b);
  }
  const mandatory: Set<number> = new Set(cuts);
  for (let slot: number = 0; slot < tracks.length; ++slot) {
    if (dirty && !dirty.has(slot)) continue;
    const track: IDeliveryTrack = tracks[slot]!;
    let keys: number[] | undefined = clocks.get(track);
    if (!cuts.length) keys = shared.filter((time) => track.keys.has(time));
    else if (keys?.length !== track.keys.size) {
      // A foreign clock can include mandatory observations outside the
      // split tree. Keys are only inserted, so size identifies a change.
      keys = [...track.keys.keys()].sort((a, b) => a - b);
      clocks.set(track, keys);
    }
    const width: number = track.width;
    const estimate: number[] = new Array<number>(width);
    const { measure } = track;
    const isRotation: boolean = measure === "turn";
    const aFround: Float64Array | null = isRotation
      ? null
      : new Float64Array(width);
    const dFround: Float64Array | null = isRotation
      ? null
      : new Float64Array(width);
    const tolerance: number = track.tolerance!;
    let cursor: number = 0;
    for (let i: number = 1; i < keys.length; ++i) {
      const left: number = keys[i - 1]!;
      const right: number = keys[i]!;
      const middle: number | undefined = splits.get(left)?.get(right);
      if (middle === undefined && !cuts.length) continue;
      if (!cuts.length && cursor < gridLength && grid[cursor]! <= left)
        cursor = AutoMovieGeometrySortedSearchOperations.searchSorted(grid, left, "right", gridLength);
      else while (cursor < gridLength && grid[cursor]! <= left) ++cursor;
      if (cursor === gridLength || grid[cursor]! >= right) continue;
      const a: ArrayLike<number> = track.keys.get(left)!;
      const b: ArrayLike<number> = track.keys.get(right)!;
      const lo: number = Math.fround(left - start);
      const hi: number = Math.fround(right - start);
      const turn: ReturnType<typeof AutoMovieGeometryQuaternion.prepareArc> | null = isRotation
        ? AutoMovieGeometryQuaternion.prepareArc(rotation(a), rotation(b))
        : null;
      if (!isRotation) {
        for (let k: number = 0; k < width; ++k) {
          const x: number = Math.fround(a[k]!);
          aFround![k] = x;
          dFround![k] = Math.fround(b[k]!) - x;
        }
      }
      let previous: boolean = false;
      for (; cursor < gridLength && grid[cursor]! < right; ++cursor) {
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
        } else {
          for (let k: number = 0; k < width; ++k)
            estimate[k] = aFround![k]! + u * dFround![k]!;
        }
        if (
          measureChannelDifference(measure, estimate, samples.get(t)![slot]!) <=
          tolerance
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
        const dyadic: boolean = middle !== undefined || !mandatory.has(t);
        const pivot: number = middle ??
          (dyadic ? left + (right - left) / 2 : t);
        const encoded: number = Math.fround(pivot - start);
        if (!(lo < encoded && encoded < hi)) {
          // Keep the existing chord and its witness. A later foreign cut
          // can still fit even when this mandatory observation cannot.
          onCollision?.(track, pivot);
          if (dyadic) break;
          previous = true;
          continue;
        }
        // The final replay measures every non-key observation against the new chords.
        delete track.residual;
        delete track.witness;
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

  function rotation(value: ArrayLike<number>): IAutoMovieQuaternion {
    return AutoMovieGeometryQuaternion.normalize({
      x: Math.fround(value[0]!),
      y: Math.fround(value[1]!),
      z: Math.fround(value[2]!),
      w: Math.fround(value[3]!),
    });
  }
}
